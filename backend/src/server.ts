import { app } from './app.js'
import { connectDatabase } from './config/database.js'
import { env } from './config/env.js'

try {
  await connectDatabase()
  app.listen(env.PORT, () => console.log(`MindSprint API listening on port ${env.PORT}`))
} catch (error) {
  console.error('Unable to connect to MongoDB. Verify MONGODB_URI credentials and Atlas network access.')
  if (error instanceof Error) console.error(error.message.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, 'mongodb://[redacted]'))
  process.exitCode = 1
}
