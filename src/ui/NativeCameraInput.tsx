"use client";

import { forwardRef } from "react";

/**
 * A hidden file input that opens the phone's own camera app (rear camera).
 * On a computer it opens the file picker. Works in browsers that cannot show a live preview.
 */
const NativeCameraInput = forwardRef<HTMLInputElement, { onPhoto: (photo: Blob) => void }>(function NativeCameraInput(
  { onPhoto },
  ref,
) {
  return (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      capture="environment"
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) onPhoto(file);
      }}
    />
  );
});

export default NativeCameraInput;
