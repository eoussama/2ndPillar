import axios from 'axios';

describe('GET /api/v1', () => {
  it('should return the index within the response wrapper', async () => {
    const res = await axios.get(`/api/v1`);

    expect(res.status).toBe(200);
    expect(res.data.success).toBe(true);
    expect(res.data.error).toBeNull();
    expect(res.data.result.name).toEqual('The Second Pillar');
  });
});

describe('GET /api/v1/date', () => {
  it('should return a Hijri and a Gregorian date', async () => {
    const res = await axios.get(`/api/v1/date?date=2024-07-07`);

    expect(res.status).toBe(200);
    expect(res.data.result.gregorian.date).toEqual('2024-07-07');
    expect(res.data.result.hijri.year).toEqual(1446);
  });
});

describe('GET /api/docs', () => {
  it('should return the OpenAPI document', async () => {
    const res = await axios.get(`/api/docs/openapi.json`);

    expect(res.status).toBe(200);
    expect(res.data.info.title).toEqual('The Second Pillar');
  });
});
