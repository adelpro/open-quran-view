# Simple Integration Guide

This guide describes how to quickly get started with `open-quran-view` using standard React components, Vanilla Web Components or React Native.

---

## 📦 Installation

To use `open-quran-view` in your project, install it via NPM, Yarn, or PNPM:

```bash
# Using NPM
npm install open-quran-view

# Using Yarn
yarn add open-quran-view

# Using PNPM
pnpm add open-quran-view
```

---

## ⚛️ React Integration

The easiest way to render a Quran page in a React application is by importing the `OpenQuranView` component.

### Basic Implementation

Here is a minimal React component that renders page 1 (Surah Al-Fatiha) using the `hafs-tanzil-unicode` layout:

```tsx
import React, { useState } from 'react';
import { OpenQuranView } from 'open-quran-view/view';

export default function QuranReader() {
  const [currentPage, setCurrentPage] = useState(1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
      {/* Controls */}
      <div style={{ display: 'flex', gap: '10px' }}>
        <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
          Previous
        </button>
        <span>Page {currentPage} of 604</span>
        <button onClick={() => setCurrentPage(p => Math.min(604, p + 1))} disabled={currentPage === 604}>
          Next
        </button>
      </div>

      {/* Quran Viewer Component */}
      <div style={{ border: '1px solid #ccc', padding: '10px', borderRadius: '8px' }}>
        <OpenQuranView
          page={currentPage}
          mushafLayout="hafs-tanzil-unicode"
          width={450}
          height={650}
          theme="light"
          onPageChange={(page) => setCurrentPage(page)}
          onWordClick={(word) => console.log('Word Clicked:', word)}
        />
      </div>
    </div>
  );
}
```

### Essential React Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `page` | `number` | `1` | Page number to display (1 to 604). |
| `mushafLayout` | `MushafLayout` (nine ids) | `"hafs-tanzil-unicode"` | Which edition to render. |
| `theme` | `"light" \| "dark"` | `"light"` | Visual color mode. |
| `width` | `number` | derived | Canvas layout width in pixels. |
| `height` | `number` | derived | Canvas layout height in pixels. |
| `onPageChange` | `(page: number) => void` | - | Callback when page navigation is triggered inside the viewer. |
| `onWordClick` | `(word: WordClickedData) => void` | - | Callback triggered when a single word is clicked. |

The React view also takes `ornamentStyle`, `numberingSystem`, `fontVariant`,
`surahNameFont`, highlight props and fullscreen options; see the
[Views API](../api/views.md) for the full list.

---

## 📱 React Native Integration

```tsx
import { OpenQuranViewRN } from 'open-quran-view/view/rn';

export default function QuranScreen() {
  return (
    <OpenQuranViewRN
      page={1}
      mushafLayout="hafs-tanzil-unicode"
      width={400}
      height={600}
      theme="light"
      ahkam
      onWordPress={(word) => console.log('Word:', word)}
      onWordLongPress={(word) => console.log('Long press:', word)}
    />
  );
}
```

The RN view ships all nine bundled editions, paints ahkam per letter with
shape-safe runs, and can switch the layer off with `ahkam={false}`. See
[React Native View](../api/views.md#react-native-view) for props, highlight
matching and exports.

---

## 🌐 Vanilla Web Component Integration

If you are using Vanilla JavaScript, HTML, or another framework (like Vue, Angular, or Svelte), you can integrate `open-quran-view` as a native Custom Element (Web Component).

### Basic Implementation

1. Register the custom element in your JavaScript entrypoint:
   ```javascript
   import { registerOpenQuranView } from 'open-quran-view/view/web';
   registerOpenQuranView();
   ```

2. Add the custom element directly to your HTML markup:
   ```html
   <!DOCTYPE html>
   <html lang="en">
   <head>
     <meta charset="UTF-8">
     <title>Quran Web Component Reader</title>
   </head>
   <body>
     
     <div class="reader-container">
       <button id="prevBtn">Previous</button>
       <button id="nextBtn">Next</button>
       
       <open-quran-view 
         id="quranViewer" 
         page="1" 
         mushaf-layout="hafs-tanzil-unicode" 
         width="450" 
         height="650" 
         theme="light">
       </open-quran-view>
     </div>

     <script type="module">
       import { registerOpenQuranView } from 'open-quran-view/view/web';
       registerOpenQuranView();

       const viewer = document.getElementById('quranViewer');
       const prevBtn = document.getElementById('prevBtn');
       const nextBtn = document.getElementById('nextBtn');

       // Attribute and Event handling
       prevBtn.addEventListener('click', () => {
         const current = parseInt(viewer.getAttribute('page'), 10);
         if (current > 1) viewer.setAttribute('page', String(current - 1));
       });

       nextBtn.addEventListener('click', () => {
         const current = parseInt(viewer.getAttribute('page'), 10);
         if (current < 604) viewer.setAttribute('page', String(current + 1));
       });

       // Listen for word click events
       viewer.addEventListener('wordClick', (event) => {
         console.log('Word Clicked (Web Component):', event.detail);
       });

       // Listen for internal page change triggers (detail is the page number)
       viewer.addEventListener('pageChange', (event) => {
         console.log('Page Changed:', event.detail);
       });
     </script>
   </body>
   </html>
   ```

---

## 🎨 Theme Support

The component offers built-in dark and light modes, swapping background textures and text coloring to ensure high readability under different lighting conditions.

```tsx
// React dark mode toggle
<OpenQuranView
  page={1}
  theme={isDarkMode ? 'dark' : 'light'}
  width={500}
  height={700}
/>
```

```html
<!-- HTML Web Component dark mode -->
<open-quran-view page="1" theme="dark" width="500" height="700"></open-quran-view>
```
