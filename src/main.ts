import { mount } from 'svelte';
import App from './ui/App.svelte';
import { startLoop } from './ui/game.svelte';
import './styles.css';
import './ui/art/buildingArt.css';

startLoop();
mount(App, { target: document.getElementById('app')! });
