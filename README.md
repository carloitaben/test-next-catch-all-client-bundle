# Testing next.js tree shaking with dynamic imports

http://localhost:3000/client-light loads a chunk of over 600 KB containing the JSON file from `ClientComponentHeavy`. The module is included in the bundle although it is never rendered 😅
