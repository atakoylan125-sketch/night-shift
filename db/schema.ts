import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core'

// A connector is scoped to exactly one owner and one desk. Its write-only
// credential is returned at creation and never stored in plaintext.
export const connectors = sqliteTable('connectors', {
  id: text('id').primaryKey(),
  owner: text('owner').notNull(),
  desk: text('desk').notNull(),
  label: text('label').notNull(),
  digest: text('digest').unique(),
  created: integer('created').notNull(),
  checked: integer('checked'),
  revoked: integer('revoked')
}, t => [index('owner_links').on(t.owner,t.created)])

export const runs = sqliteTable('runs', {
  id: integer('id').primaryKey({autoIncrement:true}),
  connector: text('connector').notNull().references(()=>connectors.id, { onDelete:'cascade' }),
  external: text('external').notNull(),
  task: text('task').notNull(),
  state: text('state').notNull(),
  message: text('message').notNull(),
  url: text('url').notNull(),
  exa: integer('exa').notNull(),
  started: integer('started').notNull(),
  updated: integer('updated').notNull(),
  seq: integer('seq').notNull()
}, t => [
  uniqueIndex('run_identity').on(t.connector,t.external),
  index('recent_updates').on(t.connector,t.updated),
  index('live_runs').on(t.connector,t.state,t.updated)
])
