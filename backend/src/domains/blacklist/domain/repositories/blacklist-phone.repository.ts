import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { BlacklistPhoneEntity } from "../entities/blacklist-phone.entity";
import { IBlacklistPhoneRepository } from "./blacklist-phone.repository.interface";

@Injectable()
export class BlacklistPhoneRepository implements IBlacklistPhoneRepository {
  constructor(
    @InjectRepository(BlacklistPhoneEntity)
    private readonly repository: Repository<BlacklistPhoneEntity>,
  ) {}

  async findAll(params: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: BlacklistPhoneEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { search, page = 1, limit = 20 } = params;

    const queryBuilder = this.repository.createQueryBuilder("blacklist_phone");

    // Load relations
    queryBuilder
      .leftJoinAndSelect("blacklist_phone.creator", "creator")
      .leftJoinAndSelect("blacklist_phone.updater", "updater");

    if (search) {
      queryBuilder.andWhere("blacklist_phone.phone ILIKE :search", {
        search: `%${search}%`,
      });
    }

    const skip = (page - 1) * limit;
    queryBuilder
      .skip(skip)
      .take(limit)
      .orderBy("blacklist_phone.createdAt", "DESC");

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async create(
    data: Partial<BlacklistPhoneEntity>,
  ): Promise<BlacklistPhoneEntity> {
    const blacklistPhone = this.repository.create(data);
    const saved = await this.repository.save(blacklistPhone);
    // Load relations after save
    const result = await this.repository
      .createQueryBuilder("blacklist_phone")
      .leftJoinAndSelect("blacklist_phone.creator", "creator")
      .leftJoinAndSelect("blacklist_phone.updater", "updater")
      .where("blacklist_phone.id = :id", { id: saved.id })
      .getOne();
    if (!result) {
      throw new Error(
        `BlacklistPhone with id ${saved.id} not found after creation`,
      );
    }
    return result;
  }

  async update(
    id: string,
    data: Partial<BlacklistPhoneEntity>,
  ): Promise<BlacklistPhoneEntity> {
    await this.repository.update(id, data);
    const blacklistPhone = await this.repository
      .createQueryBuilder("blacklist_phone")
      .leftJoinAndSelect("blacklist_phone.creator", "creator")
      .leftJoinAndSelect("blacklist_phone.updater", "updater")
      .where("blacklist_phone.id = :id", { id })
      .getOne();
    if (!blacklistPhone) {
      throw new Error(`BlacklistPhone with id ${id} not found`);
    }
    return blacklistPhone;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async findBlacklistedPhones(phoneNumbers: string[]): Promise<string[]> {
    if (!phoneNumbers || phoneNumbers.length === 0) {
      return [];
    }

    // Loại bỏ duplicate và empty values
    const uniquePhones = Array.from(
      new Set(phoneNumbers.filter((phone) => phone && phone.trim())),
    );

    if (uniquePhones.length === 0) {
      return [];
    }

    // Query để tìm các số điện thoại có trong blacklist
    const blacklisted = await this.repository
      .createQueryBuilder("blacklist_phone")
      .where("blacklist_phone.phone IN (:...phones)", { phones: uniquePhones })
      .getMany();

    return blacklisted.map((item) => item.phone);
  }
}
