import 'fake-indexeddb/auto';
import { afterEach } from 'vitest';
import { cleanup, configure } from '@testing-library/react';

// The dashboard loads several live queries (training widgets) – under parallel test
// load the default 1 s for findBy*/waitFor is too tight. Behaviour is unchanged.
configure({ asyncUtilTimeout: 3000 });

afterEach(() => cleanup());
