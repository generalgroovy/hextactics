import '../app/globals.css';
import {createRoot} from 'react-dom/client';
import GameHints from '../app/components/GameHints';
import Forge from '../app/forge/Forge';
createRoot(document.getElementById('game')).render(<><Forge/><GameHints/></>);
