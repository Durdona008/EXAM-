// src/upload/upload.service.ts
import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as path from 'path';
import * as fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

export type UploadType = 'categories' | 'products';

@Injectable()
export class UploadService {
  constructor(private readonly configService: ConfigService) {
    this.ensureUploadDirsExist();
  }

  // ─── Ensure folders exist on startup ─────────────────────────
  private ensureUploadDirsExist(): void {
    const dirs = [
      path.join(process.cwd(), 'uploads'),
      path.join(process.cwd(), 'uploads', 'categories'),
      path.join(process.cwd(), 'uploads', 'products'),
    ];
    for (const dir of dirs) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
  }

  // ─── Generate unique filename ─────────────────────────────────
  generateFilename(originalname: string): string {
    const ext = path.extname(originalname).toLowerCase();
    return `${uuidv4()}${ext}`;
  }

  // ─── Build public URL ─────────────────────────────────────────
  buildImageUrl(type: UploadType, filename: string): string {
    const baseUrl = this.configService.get<string>(
      'APP_URL',
      'http://localhost:3000',
    );
    return `${baseUrl}/uploads/${type}/${filename}`;
  }

  // ─── Save file to disk ────────────────────────────────────────
  async saveFile(
    file: Express.Multer.File,
    type: UploadType,
  ): Promise<{ filename: string; url: string; size: number; mimetype: string }> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const filename = this.generateFilename(file.originalname);
    const destDir = path.join(process.cwd(), 'uploads', type);
    const destPath = path.join(destDir, filename);

    try {
      fs.writeFileSync(destPath, file.buffer);
    } catch {
      throw new InternalServerErrorException('Failed to save image to disk');
    }

    const url = this.buildImageUrl(type, filename);

    return {
      filename,
      url,
      size: file.size,
      mimetype: file.mimetype,
    };
  }

  // ─── Delete old file from disk ────────────────────────────────
  deleteFile(type: UploadType, filename: string): void {
    const filePath = path.join(process.cwd(), 'uploads', type, filename);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // Non-critical — log but don't throw
        console.warn(`Could not delete file: ${filePath}`);
      }
    }
  }
}
