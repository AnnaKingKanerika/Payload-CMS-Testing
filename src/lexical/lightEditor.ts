/**
 * Kept apart from lightField.tsx: the Payload config imports this, and must not import admin
 * components (they bring CSS, which the CLI / migrations cannot load).
 */
const FIELD = '/lexical/lightField#LightLexicalField'

type Adapter = {
  FieldComponent: { path: string } | string
  generateImportMap?: (a: { addToImportMap: (p: string) => void }) => unknown
}

/**
 * An editor (lexicalEditor(...)) whose admin field is LightLexicalField (lightField.tsx: each
 * editor sends the browser only its own schema entries, not those of every editor nested in it).
 */
export const lightEditor = <E extends (...a: never[]) => unknown>(editor: E): E =>
  (async (...a: Parameters<E>) => {
    const adapter = (await editor(...a)) as Adapter
    const fc = adapter.FieldComponent
    const generateImportMap = adapter.generateImportMap
    return {
      ...adapter,
      FieldComponent: { ...(typeof fc === 'string' ? {} : fc), path: FIELD },
      // Lexical lists its own field component in the import map by a fixed path: add ours.
      generateImportMap: (args: Parameters<NonNullable<Adapter['generateImportMap']>>[0]) => {
        args.addToImportMap(FIELD)
        return generateImportMap?.(args)
      },
    }
  }) as unknown as E
