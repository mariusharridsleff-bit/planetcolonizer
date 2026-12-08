import { mount } from 'svelte';
import App from './ui/App.svelte';
import { startLoop } from './ui/game.svelte';
import { installAudioUnlock } from './ui/audio';
import { installShortcuts } from './ui/shortcuts';
import './styles.css';
import './ui/art/buildingArt.css';

installAudioUnlock();
startLoop();
installShortcuts();
mount(App, { target: document.getElementById('app')! });
