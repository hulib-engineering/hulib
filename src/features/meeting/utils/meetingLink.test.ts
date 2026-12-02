import { meetingLink } from './meetingLink';

describe('meetingLink', () => {
  it('keeps the meeting on the current domain and preserves its token', () => {
    expect(meetingLink('https://old.azurecontainerapps.io/en/reading?channel=session-42&token=a+b%2Bc&expireAt=123'))
      .toBe('/reading?channel=session-42&token=a+b%2Bc&expireAt=123');
  });

  it('leaves links that are not HuLib meeting links unchanged', () => {
    expect(meetingLink('https://example.com/other?channel=session-42&token=x')).toBe('https://example.com/other?channel=session-42&token=x');
    expect(meetingLink('https://example.com/reading?channel=other&token=x')).toBe('https://example.com/reading?channel=other&token=x');
  });
});
