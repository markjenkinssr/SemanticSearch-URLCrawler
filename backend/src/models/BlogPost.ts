import { v4 as uuidv4 } from 'uuid';

export interface BlogPost {
  id: string;
  title: string;
  content: string;
  url: string;
  categories: string[];
  vector?: number[];
  combinedText?: string;
  createdAt: Date;
}

export class BlogPostModel implements BlogPost {
  id: string;
  title: string;
  content: string;
  url: string;
  categories: string[];
  vector?: number[];
  combinedText?: string;
  createdAt: Date;

  constructor(data: Partial<BlogPost> = {}) {
    this.id = data.id || uuidv4();
    this.title = data.title || '';
    this.content = data.content || '';
    this.url = data.url || '';
    this.categories = data.categories || [];
    this.vector = data.vector;
    this.combinedText = data.combinedText;
    this.createdAt = data.createdAt || new Date();
  }

  generateCombinedText(): void {
    const categoriesText = this.categories.length > 0
      ? ` Categories: ${this.categories.join(', ')}`
      : '';
    this.combinedText = `${this.title}. ${this.content}${categoriesText}`;
  }
}

