import * as migration_20261125_201029_initial from './20261125_201029_initial';
import * as migration_20261125_205037_blob_storage_fields from './20261125_205037_blob_storage_fields';

export const migrations = [
  {
    up: migration_20261125_201029_initial.up,
    down: migration_20261125_201029_initial.down,
    name: '20261125_201029_initial',
  },
  {
    up: migration_20261125_205037_blob_storage_fields.up,
    down: migration_20261125_205037_blob_storage_fields.down,
    name: '20261125_205037_blob_storage_fields'
  },
];
