#!/usr/bin/env node
import { Command } from 'commander'
import { registerInit } from './init.js'
import { registerRun } from './run.js'
import { registerResume } from './resume.js'
import { registerStatus } from './status.js'

const program = new Command()
  .name('devhive')
  .description('AI agent swarm that turns a PRD into committed code')
  .version('0.1.0')

registerInit(program)
registerRun(program)
registerResume(program)
registerStatus(program)

program.parse()

export {}
