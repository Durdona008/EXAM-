// src/upload/dto/image-upload-response.dto.ts
import { ApiProperty } from '@nestjs/swagger';

export class ImageUploadDataDto {
  @ApiProperty({ example: 'a3f8c1d2-uuid-here.jpg', description: 'Stored filename (UUID-based)' })
  filename: string;

  @ApiProperty({
    example: 'http://localhost:3000/uploads/categories/a3f8c1d2-uuid-here.jpg',
    description: 'Full public URL of the uploaded image',
  })
  url: string;

  @ApiProperty({ example: 204800, description: 'File size in bytes' })
  size: number;

  @ApiProperty({ example: 'image/jpeg', description: 'MIME type of the file' })
  mimetype: string;
}

export class ImageUploadResponseDto {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Category image uploaded successfully' })
  message: string;

  @ApiProperty({ type: ImageUploadDataDto })
  data: ImageUploadDataDto;
}
