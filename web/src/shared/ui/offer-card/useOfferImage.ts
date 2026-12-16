import { useState } from 'react';

export function useOfferImage(image?: string): { src?: string; onError: () => void } {
    const [failedImage, setFailedImage] = useState<string>();

    return {
        src: image !== failedImage ? image : undefined,
        onError: () => setFailedImage(image),
    };
}
