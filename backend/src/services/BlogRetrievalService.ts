import axios from 'axios';
import { XMLParser } from 'fast-xml-parser';
import { BlogPost, BlogPostModel } from '../models/BlogPost';

export class BlogRetrievalService {
  private static readonly BASE_URL = 'https://trailheadtechnology.com/feed/?paged=';

  static async getAllBlogPosts(): Promise<BlogPost[]> {
    const blogPosts: BlogPost[] = [];
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      textNodeName: '#text',
    });

    let pageNumber = 1;
    let isEmptyPage = false;

    while (!isEmptyPage) {
      const url = `${this.BASE_URL}${pageNumber}`;

      try {
        console.log(`📡 Fetching page ${pageNumber}...`);

        const response = await axios.get(url, {
          timeout: 30000,
          validateStatus: (status) => status < 500, // Don't throw on 404
        });

        if (response.status === 404) {
          console.log(`Page ${pageNumber} not found (404). Finished fetching.`);
          break;
        }

        if (response.status !== 200) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        // Clean invalid XML characters
        const cleanedContent = this.cleanInvalidXmlCharacters(response.data);

        // Parse XML
        const feedXml = parser.parse(cleanedContent);
        const items = this.extractItems(feedXml);

        if (items.length === 0) {
          isEmptyPage = true;
        } else {
          for (const item of items) {
            const blogPost = this.parseBlogPost(item);
            blogPost.generateCombinedText();
            blogPosts.push(blogPost);
            console.log(`  📝 ${blogPost.title}`);
          }
        }
      } catch (error) {
        if (axios.isAxiosError(error)) {
          console.error(`❌ Error fetching page ${pageNumber}: ${error.message}`);
        } else {
          console.error(`❌ Error parsing page ${pageNumber}:`, error);
        }
        break;
      }

      pageNumber++;
    }

    console.log(`✅ Retrieved ${blogPosts.length} blog posts total.`);
    return blogPosts;
  }

  private static extractItems(feedXml: any): any[] {
    // Handle different RSS feed structures
    if (feedXml.rss?.channel?.item) {
      const items = feedXml.rss.channel.item;
      return Array.isArray(items) ? items : [items];
    }
    if (feedXml.feed?.entry) {
      // Atom feed format
      const entries = feedXml.feed.entry;
      return Array.isArray(entries) ? entries : [entries];
    }
    return [];
  }

  private static parseBlogPost(item: any): BlogPostModel {
    // Handle RSS format
    const title = item.title?.['#text'] || item.title || 'No Title';
    const content =
      item['content:encoded']?.['#text'] ||
      item['content:encoded'] ||
      item.description?.['#text'] ||
      item.description ||
      item.content?.['#text'] ||
      item.content ||
      'No Content';
    const url = item.link?.['#text'] || item.link || item.guid?.['#text'] || item.guid || '';
    
    // Extract categories
    let categories: string[] = [];
    if (item.category) {
      if (Array.isArray(item.category)) {
        categories = item.category.map((cat: any) => 
          typeof cat === 'string' ? cat : (cat['#text'] || cat['@_term'] || '')
        );
      } else {
        categories = [typeof item.category === 'string' 
          ? item.category 
          : (item.category['#text'] || item.category['@_term'] || '')];
      }
    }

    return new BlogPostModel({
      title,
      content,
      url,
      categories,
    });
  }

  private static cleanInvalidXmlCharacters(xmlContent: string): string {
    // Remove invalid XML characters (specifically 0x1E)
    return xmlContent.replace(/\x1E/g, '');
  }
}

