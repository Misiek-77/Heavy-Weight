// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PoseAnimation } from './PoseAnimation';

const props = { src: 'still.webp', framesSrc: 'frames.webp', alt: 'Przysiad' };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('PoseAnimation', () => {
  it('plays the video, read whole into memory, once it has loaded', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(new Blob(['mp4'], { type: 'video/mp4' }))),
    );
    const created = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:clip');
    const revoked = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    render(<PoseAnimation {...props} videoSrc="clip.mp4" />);

    const video = await screen.findByLabelText('Przysiad', { selector: 'video' });
    expect(video).toHaveAttribute('src', 'blob:clip');
    expect(video).toHaveAttribute('loop');
    expect(fetch).toHaveBeenCalledWith('clip.mp4');
    expect(created).toHaveBeenCalledTimes(1);

    // Both poses instead: the clip is let go.
    await userEvent.click(screen.getByRole('button', { name: 'Pokaż obie pozycje' }));
    expect(screen.queryByLabelText('Przysiad', { selector: 'video' })).not.toBeInTheDocument();
    expect(revoked).toHaveBeenCalledWith('blob:clip');
  });

  it('keeps the frame strip when the video cannot be loaded', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 404 })),
    );
    render(<PoseAnimation {...props} videoSrc="missing.mp4" />);
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByRole('img', { name: 'Przysiad' })).toBeInTheDocument();
    expect(document.querySelector('video')).toBeNull();
  });
});
