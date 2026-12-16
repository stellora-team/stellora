import { authenticatedRequest } from './authService';

export interface MemoryEntry {
  id: string;
  title: string;
  content: string;
  occurredOn: string;
  createdAtUtc: string;
  updatedAtUtc?: string | null;
}

export interface SaveMemoryEntryRequest {
  title: string;
  content: string;
  occurredOn: string;
}

interface MemoryPageResponse {
  items: MemoryEntry[];
  page: number;
  pageSize: number;
  totalCount: number;
}

const API_PATH = '/api/memories';

export const memoryService = {
  async list(): Promise<MemoryEntry[]> {
    const pageSize = 50;
    const entries: MemoryEntry[] = [];

    for (let page = 1; page <= 20; page += 1) {
      const result = await authenticatedRequest<MemoryPageResponse>(
        `${API_PATH}?page=${page}&pageSize=${pageSize}`,
      );
      entries.push(...result.items);
      if (result.items.length === 0 || entries.length >= result.totalCount) break;
    }

    return entries;
  },

  create(body: SaveMemoryEntryRequest): Promise<MemoryEntry> {
    return authenticatedRequest<MemoryEntry>(API_PATH, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  update(id: string, body: SaveMemoryEntryRequest): Promise<MemoryEntry> {
    return authenticatedRequest<MemoryEntry>(`${API_PATH}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  async remove(id: string): Promise<void> {
    await authenticatedRequest<void>(`${API_PATH}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
