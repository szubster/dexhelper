import { describe, expect, it } from 'vitest';
import { SyncGeneratorPaginator } from './syncPaginator.ts';

describe('SyncGeneratorPaginator', () => {
  it('should paginate an iterable source', () => {
    function* sourceGen() {
      yield 1;
      yield 2;
      yield 3;
      yield 4;
      yield 5;
    }

    const paginator = new SyncGeneratorPaginator(sourceGen);
    const iterator = paginator.paginate({ pageSize: 2 });

    let result = iterator.next();
    expect(result.value).toEqual({ items: [1, 2], hasMore: true });

    result = iterator.next();
    expect(result.value).toEqual({ items: [3, 4], hasMore: true });

    result = iterator.next();
    expect(result.value).toEqual({ items: [5], hasMore: false });

    result = iterator.next();
    expect(result.done).toBe(true);
  });

  it('should handle an empty generator', () => {
    function* emptyGen() {
      // no-op
    }

    const paginator = new SyncGeneratorPaginator(emptyGen);
    const iterator = paginator.paginate({ pageSize: 2 });

    expect(iterator.next().done).toBe(true);
  });

  it('should paginate a generator yielding objects', () => {
    function* objectGen() {
      yield { id: 1, name: 'Bulbasaur' };
      yield { id: 2, name: 'Ivysaur' };
      yield { id: 3, name: 'Venusaur' };
    }

    const paginator = new SyncGeneratorPaginator(objectGen);
    const iterator = paginator.paginate({ pageSize: 2 });

    expect(iterator.next().value).toEqual({
      items: [
        { id: 1, name: 'Bulbasaur' },
        { id: 2, name: 'Ivysaur' },
      ],
      hasMore: true,
    });

    expect(iterator.next().value).toEqual({
      items: [{ id: 3, name: 'Venusaur' }],
      hasMore: false,
    });
  });
});
