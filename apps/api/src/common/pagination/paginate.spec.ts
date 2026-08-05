import { buildPaginatedResult, parsePagination } from './paginate';

describe('parsePagination', () => {
  it('usa os defaults quando page/limit estão ausentes', () => {
    expect(parsePagination(undefined, undefined)).toEqual({
      page: 1,
      limit: 10,
    });
  });

  it('usa os valores informados quando válidos', () => {
    expect(parsePagination('2', '30')).toEqual({ page: 2, limit: 30 });
  });

  it('cai para o default quando page não é um inteiro positivo', () => {
    expect(parsePagination('0', '10')).toEqual({ page: 1, limit: 10 });
    expect(parsePagination('-1', '10')).toEqual({ page: 1, limit: 10 });
    expect(parsePagination('abc', '10')).toEqual({ page: 1, limit: 10 });
  });

  it('cai para o default quando limit não é um inteiro positivo', () => {
    expect(parsePagination('1', '0')).toEqual({ page: 1, limit: 10 });
    expect(parsePagination('1', 'abc')).toEqual({ page: 1, limit: 10 });
  });

  it('trava o limit em MAX_LIMIT (100)', () => {
    expect(parsePagination('1', '999')).toEqual({ page: 1, limit: 100 });
  });
});

describe('buildPaginatedResult', () => {
  it('monta meta com totalPages arredondado para cima', () => {
    const result = buildPaginatedResult(['a', 'b'], 25, { page: 1, limit: 10 });
    expect(result).toEqual({
      data: ['a', 'b'],
      meta: { total: 25, page: 1, limit: 10, totalPages: 3 },
    });
  });

  it('totalPages nunca é menor que 1, mesmo com total 0', () => {
    const result = buildPaginatedResult([], 0, { page: 1, limit: 10 });
    expect(result.meta.totalPages).toBe(1);
  });
});
