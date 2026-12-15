import { useGame } from './game/useGame';
import { Countdown } from './components/Countdown';
import { FxLayer } from './components/FxLayer';
import { GameScreen } from './components/GameScreen';
import { Lobby } from './components/Lobby';
import { MainMenu } from './components/MainMenu';
import { MultiplayerSetup } from './components/MultiplayerSetup';
import { ReconnectOverlay } from './components/ReconnectOverlay';
import { TableIntro } from './components/TableIntro';
import { Toasts } from './components/Toasts';

export default function App() {
  const { room, menuView } = useGame();

  let content = menuView === 'multi' ? <MultiplayerSetup /> : <MainMenu />;

  if (room) {
    if (room.phase === 'lobby' || room.phase === 'countdown') {
      content = (
        <>
          <Lobby />
          <Countdown />
        </>
      );
    } else if (room.phase === 'intro') {
      content = <TableIntro />;
    } else {
      content = <GameScreen />;
    }
  }

  return (
    <div className={`app-shell ${room ? `app-shell--${room.phase}` : ''}`}>
      <div className="app-bg" aria-hidden />
      {content}
      <Toasts />
      <FxLayer />
      <ReconnectOverlay />
    </div>
  );
}
