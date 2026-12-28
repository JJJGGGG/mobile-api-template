import { useState } from 'react';
import { Chip } from '@/components/ui/chip';
import { Stack } from '@/components/ui/stack';
import { chooseHealthState, healthState, healthStates, type HealthState } from './state';

export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_E2E__';

const states = Object.keys(healthStates).filter((state): state is HealthState => state in healthStates);

export function BuildLabel() {
  const [chosen, setChosen] = useState(healthState);
  const choose = (state: HealthState) => {
    chooseHealthState(state);
    setChosen(state);
  };
  return (
    <Stack direction="horizontal" gap={2} align="center" wrap>
      <Chip label="E2E" />
      {states.map((state) => (
        <Chip key={state} label={healthStates[state]} selected={chosen === state} onPress={() => choose(state)} />
      ))}
    </Stack>
  );
}
