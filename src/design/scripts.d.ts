declare module '*/scripts/mrp.js' {
  export default function run(navigate: (to: string) => void, setTimeout: (callback: () => void, delay?: number) => number): void
}
