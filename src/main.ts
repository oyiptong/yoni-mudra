import './app/app.css';
import App from './app/App.svelte';

const target = document.getElementById('app');

if (!target) {
  throw new Error('Root container #app not found');
}

const app = new App({
  target
});

export default app;
