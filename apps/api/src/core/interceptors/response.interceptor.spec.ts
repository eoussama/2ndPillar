import { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';

import { ResponseInterceptor } from './response.interceptor';

describe('ResponseInterceptor', () => {
  const interceptor = new ResponseInterceptor();
  const context = {} as ExecutionContext;
  const handle = (value: unknown): CallHandler => ({ handle: () => of(value) });

  it('should wrap the result', async () => {
    const response = await lastValueFrom(interceptor.intercept(context, handle({ name: 'The Second Pillar' })));

    expect(response).toEqual({
      success: true,
      error: null,
      result: { name: 'The Second Pillar' }
    });
  });

  it('should wrap lists and falsy results as they are', async () => {
    expect((await lastValueFrom(interceptor.intercept(context, handle([1, 2])))).result).toEqual([1, 2]);
    expect((await lastValueFrom(interceptor.intercept(context, handle(0)))).result).toEqual(0);
    expect((await lastValueFrom(interceptor.intercept(context, handle(false)))).result).toEqual(false);
  });

  it('should wrap the absence of result as null', async () => {
    const response = await lastValueFrom(interceptor.intercept(context, handle(undefined)));

    expect(response).toEqual({ success: true, error: null, result: null });
  });
});
