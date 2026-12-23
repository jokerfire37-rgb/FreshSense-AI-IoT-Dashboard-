import type { Classification, SensorReading } from '../types';

export type DemoConditionId = 'room-baseline' | 'fresh' | 'moderate' | 'spoiled';

export interface DemoCondition {
  id: DemoConditionId;
  label: string;
  testCondition: 'ROOM_BASELINE' | 'FRESH' | 'MODERATE' | 'SPOILED';
  description: string;
  reading: SensorReading & { freshness_status: Classification };
}

export const DEMO_CONDITIONS: DemoCondition[] = [
  {
    id: 'room-baseline',
    label: 'Room Air Baseline',
    testCondition: 'ROOM_BASELINE',
    description: 'Reference air reading; not classified as beetroot freshness.',
    reading: {
      vegetable: 'Beetroot',
      MQ2: 2400,
      MQ3: 2855,
      MQ4: 1680,
      temperature: 28.1,
      humidity: 72,
      freshness_score: null,
      freshness_status: 'NOT_TESTED',
      timestamp: null,
    },
  },
  {
    id: 'fresh',
    label: 'Fresh Beetroot',
    testCondition: 'FRESH',
    description: 'Illustrative fresh-beetroot test condition.',
    reading: {
      vegetable: 'Beetroot',
      MQ2: 850,
      MQ3: 620,
      MQ4: 780,
      temperature: 28,
      humidity: 65,
      freshness_score: 85,
      freshness_status: 'FRESH',
      timestamp: null,
    },
  },
  {
    id: 'moderate',
    label: 'Moderate Beetroot',
    testCondition: 'MODERATE',
    description: 'Illustrative moderate-beetroot test condition.',
    reading: {
      vegetable: 'Beetroot',
      MQ2: 1100,
      MQ3: 1100,
      MQ4: 1000,
      temperature: 28.5,
      humidity: 70,
      freshness_score: 55,
      freshness_status: 'MODERATE',
      timestamp: null,
    },
  },
  {
    id: 'spoiled',
    label: 'Spoiled Beetroot',
    testCondition: 'SPOILED',
    description: 'Illustrative spoiled-beetroot test condition.',
    reading: {
      vegetable: 'Beetroot',
      MQ2: 1450,
      MQ3: 1850,
      MQ4: 1350,
      temperature: 29,
      humidity: 78,
      freshness_score: 20,
      freshness_status: 'SPOILED',
      timestamp: null,
    },
  },
];

export function getDemoCondition(id: DemoConditionId): DemoCondition {
  return DEMO_CONDITIONS.find((condition) => condition.id === id) ?? DEMO_CONDITIONS[0];
}
