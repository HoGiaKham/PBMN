import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSourceOptions } from 'typeorm';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';
import { CommonModule } from 'src/common/common.module';

describe('UsersService', () => {
  let service: UsersService;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'mysql',
          host: 'localhost',
          port: 3306,
          username: 'root',
          password: 'admin',
          database: 'demo',
          synchronize: true,
          entities: [User],
        } as DataSourceOptions),
        TypeOrmModule.forFeature([User]),
        CommonModule,
      ],
      providers: [UsersService],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should create a user successfully', async () => {
    const newUser = await service.create({
      username: 'admin',
      password: 'admin',
      fullName: 'Admin',
    });

    expect(newUser).toHaveProperty('id');
    expect(newUser.username).toBe('admin');
  });

  // afterAll(async () => {
  //   // Cleanup test data nếu cần
  //   const created = await service.findByUsername('admin_test');
  //   if (created) await service.delete(created.id);
  // });
});
