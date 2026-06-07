// src/upload/upload.module.ts
import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { UploadController } from './upload.controller';
import { UploadService } from './upload.service';

@Module({
  imports: [
    MulterModule.register({
      storage: memoryStorage(), // Files are held in memory; service writes to disk
    }),
  ],
  controllers: [UploadController],
  providers: [UploadService],
  exports: [UploadService], // Export so other modules (categories, products) can reuse
})
export class UploadModule {}
