# Huffman Coding Visualizer

A sleek, interactive React web application that visualizes Huffman compression entirely on the client-side. Upload any file or paste text to instantly compute byte frequencies, build the Huffman tree, generate binary codes, and download your compressed data.

## Features

- **100% Client-Side Processing**: Your data never leaves the browser. Secure and fast.
- **Multiple Inputs**: Support for both file uploads and raw text pasting.
- **Interactive Visualizations**: 
  - Dynamic **Huffman Tree** visualization built with D3.
  - Detailed **Frequency Table** showing byte frequencies and assigned binary codes.
- **Compression Statistics**: Real-time stats comparing original size vs encoded size, compression percentage, and average code length.
- **Export Options**: 
  - Download the raw compressed binary (`.huff` file).
  - Download the generated codebook in JSON format for easy decoding or analysis.

## Technologies Used

- **Frontend Framework**: React 18 with Vite
- **Language**: TypeScript
- **Styling & UI**: Tailwind CSS, Shadcn UI, Radix UI primitives, Lucide React
- **Data Visualization**: D3.js (for rendering the Huffman Tree)

## Getting Started

Follow these instructions to get a copy of the project up and running on your local machine for development and testing purposes.

### Prerequisites

You need to have [Node.js](https://nodejs.org/) (v18+) and npm (or bun) installed.

### Installation

1. Navigate to the project directory:
   ```bash
   cd huffman-explorer-main
   ```

2. Install the dependencies:
   ```bash
   npm install
   # or
   bun install
   ```

### Running Locally

Start the development server:
```bash
npm run dev
```
The application will be available at `http://localhost:8080/` (or the port specified in your terminal).

### Building for Production

To create a production build:
```bash
npm run build
```
This will compile and optimize the assets into the `dist/` directory.

## Project Structure

- `src/components/` - Reusable UI components including the `HuffmanTreeView`, `FrequencyTable`, `StatsPanel`, and dropzone.
- `src/lib/huffman.ts` - The core algorithmic logic for Huffman encoding, tree building, and bit packing.
- `src/pages/` - The main application views, including `Index.tsx` which orchestrates the visualization flow.

## License

This project is licensed under the MIT License.
