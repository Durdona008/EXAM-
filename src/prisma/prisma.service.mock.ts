// src/prisma/prisma.service.mock.ts
/**
 * Centralized Prisma mock factory.
 * Every model method is a jest.fn() so tests can spy / override as needed.
 *
 * Usage:
 *   providers: [{ provide: PrismaService, useValue: createPrismaMock() }]
 */

type DeepMock<T> = {
  [K in keyof T]: T[K] extends (...args: any[]) => any
    ? jest.Mock
    : DeepMock<T[K]>;
};

function modelMock() {
  return {
    findUnique:  jest.fn(),
    findFirst:   jest.fn(),
    findMany:    jest.fn(),
    create:      jest.fn(),
    update:      jest.fn(),
    delete:      jest.fn(),
    deleteMany:  jest.fn(),
    upsert:      jest.fn(),
    count:       jest.fn(),
    aggregate:   jest.fn(),
    groupBy:     jest.fn(),
    updateMany:  jest.fn(),
  };
}

export function createPrismaMock() {
  return {
    user:        modelMock(),
    category:    modelMock(),
    product:     modelMock(),
    reservation: modelMock(),
    order:       modelMock(),
    orderItem:   modelMock(),
    review:      modelMock(),
    $transaction: jest.fn().mockImplementation((arg: any) => {
      // If passed an array (interactive transaction), resolve all
      if (Array.isArray(arg)) return Promise.all(arg);
      // If passed a callback, call it with the mock itself
      return arg(createPrismaMock());
    }),
    $connect:    jest.fn(),
    $disconnect: jest.fn(),
  };
}

export type PrismaMock = ReturnType<typeof createPrismaMock>;
