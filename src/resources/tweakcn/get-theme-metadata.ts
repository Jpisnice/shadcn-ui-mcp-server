import fs from 'fs';

export async function handleGetThemeMetadata() {
  try {
    const metadataPath = new URL(
      '../../tools/tweakcn/assets_function/all_41_themes_metadata.json',
      import.meta.url
    );

    if (!fs.existsSync(metadataPath)) {
      throw new Error(`Metadata file not found at ${metadataPath}`);
    }

    const content = await fs.promises.readFile(metadataPath, 'utf8');

    return {
      content,
      contentType: 'application/json'
    };
  } catch (error) {
    throw new Error(`Failed to read theme metadata: ${error instanceof Error ? error.message : String(error)}`);
  }
}
