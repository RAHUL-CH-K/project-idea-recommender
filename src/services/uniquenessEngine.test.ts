import { describe, expect, it } from 'vitest';
import {
  analyzeProjectUniqueness,
  extractTopKeywords,
  normalizeAndTokenize,
} from './uniquenessEngine.ts';
import type { ProjectIdea } from '../types/index.ts';

const sampleCatalog: ProjectIdea[] = [
  {
    id: 'cat-1',
    title: 'Solar Greenhouse Sensor Telemetry Network',
    domain: 'IoT',
    difficulty: 'Intermediate',
    estimatedWeeks: 10,
    teamSize: 'Team of 2–3',
    summary: 'Monitor soil moisture and greenhouse temperature via ESP32 and MQTT.',
    problemStatement: 'Campus greenhouses lack continuous automated moisture alerts.',
    proposedSolution: 'Deploy ESP32 nodes publishing telemetry over MQTT to InfluxDB.',
    uniqueSolution: 'Low-power solar sleep scheduling.',
    requiredSkills: ['ESP32', 'MQTT', 'Python'],
    technologies: ['ESP32', 'MQTT', 'InfluxDB'],
    roadmap: [],
    academicFit: 'IoT capstone',
  },
];

describe('uniquenessEngine', () => {
  it('normalizes and removes stopwords', () => {
    const tokens = normalizeAndTokenize('The Student System using Python and ESP32!');
    expect(tokens).toEqual(['python', 'esp32']);
  });

  it('extracts top keywords deterministically', () => {
    const keywords = extractTopKeywords('quantum cryptography quantum lattice security', 2);
    expect(keywords[0]).toBe('quantum');
  });

  it('detects high overlap against a matching catalog project', () => {
    const result = analyzeProjectUniqueness(
      {
        title: 'Solar Greenhouse Sensor Telemetry Network',
        domain: 'IoT',
        problemStatement: 'Campus greenhouses lack continuous automated moisture alerts.',
        proposedSolution: 'Deploy ESP32 nodes publishing telemetry over MQTT to InfluxDB.',
        technologies: ['ESP32', 'MQTT', 'InfluxDB'],
        keyFeatures: ['Moisture alerts'],
      },
      sampleCatalog,
    );
    expect(result.verdict).toBe('High Overlap');
    expect(result.overallSimilarityPercent).toBeGreaterThanOrEqual(60);
    expect(result.similarProjects[0].projectId).toBe('cat-1');
  });

  it('returns Highly Original for an unrelated domain and stack', () => {
    const result = analyzeProjectUniqueness(
      {
        title: 'Zero-Knowledge Verifiable Ballot Ledger',
        domain: 'Cybersecurity',
        problemStatement: 'Student union elections need verifiable tally audits without revealing ballots.',
        proposedSolution: 'Use homomorphic commitments and Rust verification microservices.',
        technologies: ['Rust', 'PostgreSQL', 'WebAssembly'],
        keyFeatures: ['ZK proofs', 'Audit receipts', 'Offline tally'],
      },
      sampleCatalog,
    );
    expect(result.verdict).toBe('Highly Original');
    expect(result.uniquenessScorePercent).toBeGreaterThan(65);
  });
});
