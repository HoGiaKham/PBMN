/**
 * Centralized exports cho base classes và interfaces
 */

// Repository pattern
export { IBaseRepository } from "./base.repository.interface";
export { BaseRepository } from "./base.repository";

// Service pattern (legacy - nên dùng repository pattern)
export { BaseCrudService } from "./base-crud.service";

