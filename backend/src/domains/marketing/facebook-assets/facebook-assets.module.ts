import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { FacebookAdAccountsModule } from 'src/domains/facebook-ad-accounts/facebook-ad-accounts.module';
import { FacebookVideosController } from './facebook-videos.controller';
import { FacebookImagesController } from './facebook-images.controller';
import { FacebookPostsController } from './facebook-posts.controller';
import { FacebookVideosService } from './facebook-videos.service';
import { FacebookImagesService } from './facebook-images.service';
import { FacebookPostsService } from './facebook-posts.service';

@Module({
  imports: [HttpModule, FacebookAdAccountsModule],
  controllers: [
    FacebookVideosController,
    FacebookImagesController,
    FacebookPostsController,
  ],
  providers: [
    FacebookVideosService,
    FacebookImagesService,
    FacebookPostsService,
  ],
  exports: [FacebookVideosService, FacebookImagesService, FacebookPostsService],
})
export class FacebookAssetsModule {}
