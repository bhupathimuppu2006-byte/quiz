import mongoose from 'mongoose'
import { z } from 'zod'
import { connectDatabase } from '../config/database.js'
import { Quiz } from '../models/Quiz.js'

type Topic = { name: string; meaning: string }

const banks: Record<string, Topic[]> = {
  Programming: [
    { name: 'variables', meaning: 'named storage locations used to hold values that a program can read or update' },
    { name: 'functions', meaning: 'reusable blocks of code that perform a defined task and may return a value' },
    { name: 'loops', meaning: 'control structures that repeat a block of instructions while a condition holds' },
    { name: 'arrays', meaning: 'ordered collections that let a program access related values by position' },
    { name: 'recursion', meaning: 'a technique where a function solves a problem by calling itself on a smaller case' },
    { name: 'encapsulation', meaning: 'an object-oriented principle that keeps data and the operations on it together' },
    { name: 'Boolean expressions', meaning: 'expressions that evaluate to either true or false' },
    { name: 'exception handling', meaning: 'the structured process of responding to errors without abruptly stopping a program' },
    { name: 'immutable values', meaning: 'values that cannot be changed after they have been created' },
    { name: 'Big-O notation', meaning: 'a way to describe how an algorithm’s resource use grows as input size increases' },
  ],
  'Web Development': [
    { name: 'HTML', meaning: 'the markup language used to structure content on web pages' },
    { name: 'CSS', meaning: 'the stylesheet language used to control the presentation of web documents' },
    { name: 'HTTP', meaning: 'the request-response protocol used to transfer resources between web clients and servers' },
    { name: 'responsive design', meaning: 'an approach that adapts a page layout to different screen sizes and devices' },
    { name: 'DOM', meaning: 'the browser-provided tree representation of a web document that scripts can inspect and update' },
    { name: 'semantic HTML', meaning: 'the use of elements whose names communicate the meaning and role of their content' },
    { name: 'cookies', meaning: 'small pieces of data that a browser stores and sends with matching web requests' },
    { name: 'CORS', meaning: 'a browser security mechanism that lets servers specify which origins may access their responses' },
    { name: 'accessibility', meaning: 'designing web experiences so people with different abilities can use them' },
    { name: 'client-side rendering', meaning: 'building or updating a page in the browser using JavaScript' },
  ],
  Cybersecurity: [
    { name: 'multi-factor authentication', meaning: 'verifying identity with two or more different kinds of evidence' },
    { name: 'encryption', meaning: 'transforming readable data into ciphertext that requires a key to recover' },
    { name: 'phishing', meaning: 'deceptive messages designed to trick people into revealing information or taking unsafe actions' },
    { name: 'least privilege', meaning: 'giving each user or process only the permissions needed for its task' },
    { name: 'hashing', meaning: 'a one-way transformation that produces a fixed-size digest from input data' },
    { name: 'SQL injection', meaning: 'an attack where untrusted input changes the meaning of a database query' },
    { name: 'security patching', meaning: 'applying software updates that correct known vulnerabilities' },
    { name: 'symmetric encryption', meaning: 'encryption that uses the same secret key to encrypt and decrypt data' },
    { name: 'public-key cryptography', meaning: 'cryptography that uses a mathematically linked public and private key pair' },
    { name: 'defense in depth', meaning: 'using multiple independent safeguards so one failure does not expose a system' },
  ],
  'Database Management': [
    { name: 'primary keys', meaning: 'columns or fields that uniquely identify each record in a table' },
    { name: 'foreign keys', meaning: 'fields that reference keys in another table to represent relationships' },
    { name: 'normalization', meaning: 'organizing relational data to reduce unwanted duplication and update anomalies' },
    { name: 'indexes', meaning: 'data structures that help a database find records without scanning every row' },
    { name: 'transactions', meaning: 'groups of database operations treated as one logical unit' },
    { name: 'ACID atomicity', meaning: 'the guarantee that a transaction happens completely or not at all' },
    { name: 'SQL SELECT', meaning: 'a statement used to retrieve rows and columns from a relational database' },
    { name: 'database constraints', meaning: 'rules enforced by a database to keep stored data valid' },
    { name: 'document databases', meaning: 'databases that store records as flexible, self-contained documents' },
    { name: 'aggregation', meaning: 'processing that combines multiple records to calculate summarized results' },
  ],
  'General Knowledge': [
    { name: 'the water cycle', meaning: 'the continuous movement of water through evaporation, condensation, and precipitation' },
    { name: 'the equator', meaning: 'the imaginary line at zero degrees latitude that divides Earth into hemispheres' },
    { name: 'photosynthesis', meaning: 'the process by which plants use light energy to make sugars from water and carbon dioxide' },
    { name: 'the United Nations', meaning: 'an international organization founded to promote cooperation and peace among nations' },
    { name: 'the solar system', meaning: 'the Sun and the celestial objects gravitationally bound to it' },
    { name: 'the printing press', meaning: 'a technology that made producing books and other texts at scale possible' },
    { name: 'the metric system', meaning: 'a decimal-based measurement system built around units such as metres and grams' },
    { name: 'the human heart', meaning: 'a muscular organ that pumps blood through the circulatory system' },
    { name: 'renewable energy', meaning: 'energy from sources that are naturally replenished on a human timescale' },
    { name: 'latitude', meaning: 'a geographic coordinate that measures distance north or south of the equator' },
  ],
  'Aptitude and Reasoning': [
    { name: 'deductive reasoning', meaning: 'drawing a conclusion that must follow when the premises are true' },
    { name: 'inductive reasoning', meaning: 'forming a probable general conclusion from observed examples' },
    { name: 'a median', meaning: 'the middle value in an ordered data set, or the mean of two middle values' },
    { name: 'a ratio', meaning: 'a comparison of two quantities by division' },
    { name: 'a percentage', meaning: 'a proportion expressed as a number out of one hundred' },
    { name: 'a necessary condition', meaning: 'a requirement that must be true for another statement to hold' },
    { name: 'a sufficient condition', meaning: 'a condition that guarantees a stated outcome' },
    { name: 'a number pattern', meaning: 'a sequence whose terms follow a consistent rule' },
    { name: 'a probability', meaning: 'a numerical measure from zero to one of how likely an event is' },
    { name: 'a weighted average', meaning: 'an average in which values contribute according to assigned weights' },
  ],
  'Operating Systems': [
    { name: 'a process', meaning: 'a program instance currently being executed by the operating system' },
    { name: 'a thread', meaning: 'a sequence of execution within a process that can share its memory' },
    { name: 'virtual memory', meaning: 'a memory-management technique that gives processes a larger address space abstraction' },
    { name: 'a file system', meaning: 'the method an operating system uses to organize and retrieve stored files' },
    { name: 'a device driver', meaning: 'software that lets an operating system communicate with a hardware device' },
    { name: 'a system call', meaning: 'a controlled request from an application to an operating system service' },
    { name: 'CPU scheduling', meaning: 'the operating system’s decision about which ready process runs next' },
    { name: 'a deadlock', meaning: 'a state where processes wait indefinitely for resources held by one another' },
    { name: 'a kernel', meaning: 'the core part of an operating system that manages hardware and system resources' },
    { name: 'a permission bit', meaning: 'a file attribute that controls which users may read, write, or execute it' },
  ],
  'Computer Networks': [
    { name: 'an IP address', meaning: 'a logical identifier used to locate a device on an IP network' },
    { name: 'DNS', meaning: 'the system that translates domain names into network records such as IP addresses' },
    { name: 'TCP', meaning: 'a transport protocol that provides reliable, ordered delivery of a byte stream' },
    { name: 'UDP', meaning: 'a connectionless transport protocol that sends datagrams without guaranteeing delivery' },
    { name: 'a router', meaning: 'a network device that forwards packets between different networks' },
    { name: 'a subnet mask', meaning: 'a value that separates the network and host portions of an IPv4 address' },
    { name: 'TLS', meaning: 'a protocol that protects data in transit using encryption and authenticated endpoints' },
    { name: 'a default gateway', meaning: 'the next-hop device used to reach destinations outside a local network' },
    { name: 'packet switching', meaning: 'sending data as packets that can travel independently across a network' },
    { name: 'DHCP', meaning: 'a protocol that automatically leases network configuration to client devices' },
  ],
}

const questionSchema = z.object({
  questionText: z.string().min(10),
  options: z.array(z.string()).length(4),
  correctAnswer: z.string(),
  explanation: z.string().min(10),
}).refine((question) => question.options.includes(question.correctAnswer))

const difficulties = ['Easy', 'Moderate', 'Difficult'] as const
const questionTemplates: Record<(typeof difficulties)[number], (name: string) => string> = {
  Easy: (name) => `Which statement best describes ${name}?`,
  Moderate: (name) => `When working with ${name}, which description is the most accurate?`,
  Difficult: (name) => `Which principle should guide a decision involving ${name}?`,
}

async function seed(): Promise<void> {
  await connectDatabase()
  let inserted = 0
  const uniqueQuestionTexts = new Set<string>()
  for (const [category, topics] of Object.entries(banks)) {
    if (topics.length !== 10) throw new Error(`${category} must have exactly 10 seed topics.`)
    for (const difficulty of difficulties) {
      const questions = topics.map((topic, index) => {
        const distractors = [1, 2, 3].map((step) => topics[(index + step) % topics.length].meaning)
        const options = [topic.meaning, ...distractors]
        const shift = (index + (difficulty === 'Easy' ? 0 : difficulty === 'Moderate' ? 1 : 2)) % options.length
        const shuffled = options.map((_, optionIndex) => options[(optionIndex + shift) % options.length])
        const question = questionSchema.parse({
          questionText: questionTemplates[difficulty](topic.name),
          options: shuffled,
          correctAnswer: topic.meaning,
          explanation: `${topic.name} refers to ${topic.meaning}.`,
        })
        if (uniqueQuestionTexts.has(question.questionText)) throw new Error(`Duplicate seed question: ${question.questionText}`)
        uniqueQuestionTexts.add(question.questionText)
        return question
      })
      const quiz = await Quiz.findOneAndUpdate(
        { category, difficulty },
        { $set: { title: `${category} · ${difficulty}`, category, difficulty, description: `A focused ten-question ${difficulty.toLowerCase()} sprint in ${category}.`, questions } },
        { upsert: true, new: true, runValidators: true },
      )
      inserted += quiz.questions.length
    }
  }
  if (inserted !== 240) throw new Error(`Expected 240 questions, prepared ${inserted}.`)
  console.log(`Seed complete: ${inserted} questions across ${Object.keys(banks).length * difficulties.length} quizzes.`)
}

seed()
  .catch((error: unknown) => {
    console.error('Quiz seed failed.', error)
    process.exitCode = 1
  })
  .finally(async () => mongoose.disconnect())
