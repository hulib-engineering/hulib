import { uploadCoverBlob } from './uploadCoverBlob';

describe('uploadCoverBlob', () => {
  it('returns the uploaded cover ID', async () => {
    const upload = jest.fn(() => ({ unwrap: jest.fn().mockResolvedValue({ file: { id: 'cover-1' } }) }));

    await expect(uploadCoverBlob(new Blob(['image']), 'cover.png', upload as never)).resolves.toBe('cover-1');
  });

  it('reports upload failures and missing IDs', async () => {
    const rejected = jest.fn(() => ({ unwrap: jest.fn().mockRejectedValue(new Error('upload failed')) }));
    const missing = jest.fn(() => ({ unwrap: jest.fn().mockResolvedValue({}) }));

    await expect(uploadCoverBlob(new Blob(['image']), 'cover.png', rejected as never)).rejects.toThrow('upload failed');
    await expect(uploadCoverBlob(new Blob(['image']), 'cover.png', missing as never)).rejects.toThrow('file ID');
  });
});
