// src/upload/upload.controller.ts
import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  HttpCode,
  HttpStatus,
  Version,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { UploadService } from './upload.service';
import { ImageUploadResponseDto } from './dto/image-upload-response.dto';
import { imageFileFilter, MAX_FILE_SIZE } from './upload.constants';

@ApiTags('upload')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  // ─── POST /upload/category-image ─────────────────────────────
  @Post('category-image')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_FILE_SIZE },
      fileFilter: imageFileFilter,
    }),
  )
  @ApiOperation({
    summary: 'Upload category image',
    description:
      'Upload an image for a category. Allowed formats: jpg, jpeg, png, webp. Max size: 5MB. **Admin only.**',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Image file for the category',
    schema: {
      type: 'object',
      required: ['image'],
      properties: {
        image: {
          type: 'string',
          format: 'binary',
          description: 'Image file (jpg, jpeg, png, webp — max 5MB)',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Image uploaded successfully',
    type: ImageUploadResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid file type or size exceeded' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden – Admin only' })
  async uploadCategoryImage(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ImageUploadResponseDto> {
    const result = await this.uploadService.saveFile(file, 'categories');

    return {
      success: true,
      message: 'Category image uploaded successfully',
      data: result,
    };
  }

  // ─── POST /upload/product-image ──────────────────────────────
  @Post('product-image')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_FILE_SIZE },
      fileFilter: imageFileFilter,
    }),
  )
  @ApiOperation({
    summary: 'Upload product image',
    description:
      'Upload an image for a product. Allowed formats: jpg, jpeg, png, webp. Max size: 5MB. **Admin only.**',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Image file for the product',
    schema: {
      type: 'object',
      required: ['image'],
      properties: {
        image: {
          type: 'string',
          format: 'binary',
          description: 'Image file (jpg, jpeg, png, webp — max 5MB)',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Image uploaded successfully',
    type: ImageUploadResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid file type or size exceeded' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden – Admin only' })
  async uploadProductImage(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ImageUploadResponseDto> {
    const result = await this.uploadService.saveFile(file, 'products');

    return {
      success: true,
      message: 'Product image uploaded successfully',
      data: result,
    };
  }
}
