// src/products/products.controller.ts
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiQuery,
  ApiExtraModels,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductQueryDto, ProductSort } from './dto/product-query.dto';
import {
  ProductResponseDto,
  PaginatedProductsDto,
} from './dto/product-response.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard as AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('products')
@ApiExtraModels(ProductResponseDto, PaginatedProductsDto)
@Controller({ path: 'products', version: '1' })
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // ─── POST /products ───────────────────────────────────────────────────────
  @Post()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Create a new product',
    description: '**Admin only.** Creates a new product linked to an existing category.',
  })
  @ApiBody({ type: CreateProductDto })
  @ApiResponse({ status: 201, description: 'Product created', type: ProductResponseDto })
  @ApiResponse({ status: 400, description: 'Validation failed or categoryId not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — Admin only' })
  async create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  // ─── GET /products ────────────────────────────────────────────────────────
  @Get()
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Search & filter products',
    description: `Public endpoint. Supports full-text search, category, price range, availability, and sort presets.

**Sort presets:**
| Value | Meaning |
|---|---|
| \`newest\` | Latest first *(default)* |
| \`oldest\` | Oldest first |
| \`price_asc\` | Cheapest first |
| \`price_desc\` | Most expensive first |

**Examples:**
\`\`\`
GET /api/v1/products?search=latte
GET /api/v1/products?categoryId=<uuid>
GET /api/v1/products?minPrice=10000&maxPrice=50000
GET /api/v1/products?sort=price_desc
GET /api/v1/products?search=coffee&isAvailable=true&sort=price_asc&page=1&limit=20
\`\`\``,
  })
  @ApiQuery({ name: 'search',      required: false, description: 'Search by product name (partial, case-insensitive)', example: 'latte' })
  @ApiQuery({ name: 'categoryId',  required: false, description: 'Filter by category UUID', example: '550e8400-e29b-41d4-a716-446655440000' })
  @ApiQuery({ name: 'minPrice',    required: false, description: 'Minimum price (inclusive)', example: 10000 })
  @ApiQuery({ name: 'maxPrice',    required: false, description: 'Maximum price (inclusive)', example: 50000 })
  @ApiQuery({ name: 'isAvailable', required: false, description: 'Filter by availability', example: true })
  @ApiQuery({ name: 'sort',        required: false, enum: ProductSort, description: 'Sort preset', example: ProductSort.NEWEST })
  @ApiQuery({ name: 'page',        required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit',       required: false, description: 'Items per page (max 100)', example: 10 })
  @ApiResponse({
    status: 200,
    description: 'Paginated product list',
    type: PaginatedProductsDto,
    schema: {
      example: {
        success: true,
        statusCode: 200,
        data: {
          data: [
            {
              id: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234',
              name: 'Caramel Latte',
              description: 'Rich espresso with caramel syrup',
              price: 25000,
              image: 'http://localhost:3000/uploads/products/abc.jpg',
              isAvailable: true,
              categoryId: '550e8400-e29b-41d4-a716-446655440000',
              category: { id: '550e...', name: 'Drinks', image: null },
              createdAt: '2024-01-15T10:30:00.000Z',
              updatedAt: '2024-01-15T10:30:00.000Z',
            },
          ],
          meta: {
            total: 1,
            page: 1,
            limit: 10,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
            filters: {
              search: 'latte',
              categoryId: null,
              minPrice: null,
              maxPrice: null,
              isAvailable: null,
              sort: 'newest',
            },
          },
        },
      },
    },
  })
  async findAll(@Query() query: ProductQueryDto) {
    return this.productsService.findAll(query);
  }

  // ─── GET /products/category/:categoryId ──────────────────────────────────
  // Placed BEFORE /:id so "category" is not parsed as a UUID
  @Get('category/:categoryId')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get products by category (route param)',
    description: 'Alternative to `?categoryId=`. Supports all same filters.',
  })
  @ApiParam({ name: 'categoryId', description: 'Category UUID', example: '550e8400-e29b-41d4-a716-446655440000' })
  @ApiResponse({ status: 200, description: 'Products by category', type: PaginatedProductsDto })
  @ApiResponse({ status: 400, description: 'Invalid UUID or category not found' })
  async findByCategory(
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Query() query: ProductQueryDto,
  ) {
    return this.productsService.findByCategory(categoryId, query);
  }

  // ─── GET /products/:id ────────────────────────────────────────────────────
  @Get(':id')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get a single product by ID' })
  @ApiParam({ name: 'id', description: 'Product UUID', example: '7b14a3d1-fc4e-4b5e-8c91-2a3f9e0d1234' })
  @ApiResponse({ status: 200, description: 'Product found', type: ProductResponseDto })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.findOne(id);
  }

  // ─── PATCH /products/:id ──────────────────────────────────────────────────
  @Patch(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update a product', description: '**Admin only.** All fields optional.' })
  @ApiParam({ name: 'id', description: 'Product UUID' })
  @ApiBody({ type: UpdateProductDto })
  @ApiResponse({ status: 200, description: 'Product updated', type: ProductResponseDto })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productsService.update(id, dto);
  }

  // ─── DELETE /products/:id ─────────────────────────────────────────────────
  @Delete(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete a product', description: '**Admin only.**' })
  @ApiParam({ name: 'id', description: 'Product UUID' })
  @ApiResponse({ status: 200, description: 'Product deleted' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.remove(id);
  }
}
