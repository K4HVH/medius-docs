import type { Component } from 'solid-js';
import { ComparisonPage } from './parts';

const Input: Component = () => <ComparisonPage path="/comparison/input" lead={<p>Button, key and controller input: latency, locks, timed input and event streams.</p>} />;

export default Input;
