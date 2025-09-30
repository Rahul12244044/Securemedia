import 'dotenv/config';
import express from 'express';
import { createYoga } from 'graphql-yoga';
import { makeExecutableSchema } from '@graphql-tools/schema';
import resolvers  from "./resolvers";

// GraphQL schema
const typeDefs = `
  type Asset { 
    id: ID!
    filename: String!
    mime: String!
    size: Int!
    storagePath: String!
    status: String!
  }

  type UploadTicket { 
    assetId: ID!
    storagePath: String!
    uploadUrl: String!
    downloadUrl: String
    expiresAt: String!
    nonce: String!
  }

  type Query {
    _dummy: String
  }

  type Mutation {
    createUploadUrl(filename: String!, mime: String!, size: Int!): UploadTicket!
  }
`;

// Create executable schema
const schema = makeExecutableSchema({ typeDefs, resolvers });

// Create Yoga instance
const yoga = createYoga({
  schema,
  graphqlEndpoint: '/graphql',
  context: ({ request }) => {
    // Extract user from headers (replace with real auth in production)
    const userId = request.headers.get('x-user-id') || 'test-user';
    return { user: { id: userId } };
  },
});

const app = express();
app.use('/graphql', yoga);

app.listen(4000, () => {
  console.log('🚀 GraphQL API running at http://localhost:4000/graphql');
});
