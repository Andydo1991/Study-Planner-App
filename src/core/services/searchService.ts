import type { SearchResultDto } from '../../shared/types/dto';
import type { SearchRepository } from '../types/repositories';

export class SearchService {
  constructor(private readonly repo: SearchRepository) {}

  query(query: string, limit = 20): SearchResultDto[] {
    const trimmed = query.trim();
    if (!trimmed) {
      return [];
    }
    return this.repo.search(trimmed, limit);
  }
}
