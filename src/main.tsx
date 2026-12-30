import { render } from 'preact';
import { App } from './app';
import { guessLocale } from './core/locale';
import { startOffline } from './core/offline/client';
import { openStorage } from './core/storage';
import type { Answer } from './games/satwa/engine/history';
import './styles.css';

const root = document.getElementById('app');
if (!root) throw new Error('index.html has no #app element');

const storage = await openStorage<Answer>();
startOffline();
render(<App storage={storage} locale={guessLocale(navigator.languages)} />, root);
