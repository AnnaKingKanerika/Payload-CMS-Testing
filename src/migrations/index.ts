import * as migration_20261125_201029_initial from './20261125_201029_initial';

export const migrations = [
  {
    up: migration_20261125_201029_initial.up,
    down: migration_20261125_201029_initial.down,
    name: '20261125_201029_initial'
  },
];
