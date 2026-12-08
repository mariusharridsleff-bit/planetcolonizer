import { mount } from 'svelte';
import App from './ui/App.svelte';
import { startLoop } from './ui/game.svelte';
import { installAudioUnlock } from './ui/audio';
import './styles.css';
import './ui/art/buildingArt.css';

installAudioUnlock();
startLoop();
mount(App, { target: document.getElementById('app')! });
