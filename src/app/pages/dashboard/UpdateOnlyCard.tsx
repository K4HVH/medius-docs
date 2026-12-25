import { Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { Button } from '../../../components/inputs/Button';
import { PROTO_VER } from '../../../dashboard/protocol';
import { useDashboard } from './context';
import { Panel } from '../../shell/Panel';

// A box this page can update but not control: on an older protocol, or a newer one.
const UpdateOnlyCard = (props: { use: string }) => {
  const dash = useDashboard();
  const navigate = useNavigate();
  const proto = () => dash.version()?.protoVer ?? 0;
  return (
    <Show
      when={proto() > PROTO_VER}
      fallback={
        <Panel id="update-needed" title="Update needed" wide transient>
          <p>This box's firmware is too old for this page. Update it to use {props.use}.</p>
          <div class="acts">
            <Button variant="primary" onClick={() => navigate('/dashboard/update')}>
              Update
            </Button>
          </div>
        </Panel>
      }
    >
      <Panel id="newer-firmware" title="Newer firmware" wide transient>
        <p>
          This page is too old for the box's firmware. Reload to check for a newer page. The box can still be
          flashed by hand, on the Flash page.
        </p>
        <div class="acts">
          <Button variant="primary" onClick={() => window.location.reload()}>
            Reload
          </Button>
          <Button variant="secondary" onClick={() => navigate('/dashboard/flash')}>
            Flash
          </Button>
        </div>
      </Panel>
    </Show>
  );
};

export default UpdateOnlyCard;
