import { v4 as uuidv4 } from 'uuid';

export interface EmbeddingDocument {
  id: string;
  url: string;
  inputText: string;
  vector?: number[];
  createdAt: Date;
  timestamp?: number;
}

export class EmbeddingDocumentModel implements EmbeddingDocument {
  id: string;
  url: string;
  inputText: string;
  vector?: number[];
  createdAt: Date;
  timestamp?: number;

  constructor(data: Partial<EmbeddingDocument> = {}) {
    this.id = data.id || uuidv4();
    this.url = data.url || '';
    this.inputText = data.inputText || '';
    this.vector = data.vector;
    this.createdAt = data.createdAt || new Date();
    this.timestamp = data.timestamp || Date.now();
  }
}

