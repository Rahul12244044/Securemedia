import { supabase } from './supabase';
import { randomUUID } from 'crypto';
import { YogaInitialContext } from 'graphql-yoga';

interface CreateUploadUrlArgs {
  filename: string;
  mime: string;
  size: number;
}

interface GraphQLContext extends YogaInitialContext {
  user?: { id: string };
}

const resolvers = {
  Query: {
    _dummy: () => "Hello World",
  },
  Mutation: {
    createUploadUrl: async (
      _: unknown,
      { filename, mime, size }: CreateUploadUrlArgs,
      context: GraphQLContext
    ) => {
      const { user } = context;
      if (!user) throw new Error('UNAUTHENTICATED');

      const assetId = randomUUID();
      const nonce = randomUUID();

      // Safe storage path
      const storagePath = `private/${user.id}/${new Date().getFullYear()}/${
        new Date().getMonth() + 1
      }/${assetId}-${filename.replace(/\s/g, '_')}`;

      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 min TTL

      // Insert asset into database
      const { error: assetError } = await supabase.from('asset').insert({
        id: assetId,
        owner_id: user.id,
        filename,
        mime,
        size,
        storage_path: storagePath,
        status: 'draft',
      });
      if (assetError) throw new Error(assetError.message);

      // Insert upload ticket
      const { error: ticketError } = await supabase.from('upload_ticket').insert({
        asset_id: assetId,
        user_id: user.id,
        nonce,
        mime,
        size,
        storage_path: storagePath,
        expires_at: expiresAt.toISOString(),
        used: false,
      });
      if (ticketError) throw new Error(ticketError.message);

      // Generate signed download URL (client uploads directly using storagePath)
      const { data: signedUrlData, error: signedUrlError } = await supabase
        .storage
        .from('private')
        .createSignedUrl(storagePath, 5 * 60); // 5 min TTL

      if (signedUrlError) throw new Error(signedUrlError.message);

      return {
        assetId,
        storagePath,
        uploadUrl: storagePath, // client uses this path to upload
        downloadUrl: signedUrlData?.signedUrl || null,
        expiresAt: expiresAt.toISOString(),
        nonce,
      };
    },
  },
};
export default resolvers;
