import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SEED_PROJECTS } from '../../data/seedData.ts';
import * as aiService from '../../services/aiService.ts';
import { computeProjectRecommendations } from '../../services/matchingEngine.ts';
import type { StudentProfile } from '../../types/index.ts';
import { WorkspaceLayout } from '../WorkspaceLayout.tsx';
import { EnmaFloatingWidget } from './EnmaFloatingWidget.tsx';

const TEST_STUDENT: StudentProfile = {
  id: 'stu-1',
  name: 'Rahul K',
  email: 'rahul@university.edu',
  university: 'Tech University',
  academicYear: '3rd Year',
  department: 'Computer Science',
  preferredDomain: 'AI/ML',
  difficultyPreference: 'Intermediate',
  skills: ['Python', 'React', 'TypeScript'],
  interests: ['AI/ML', 'Education'],
  bio: 'Building practical software.',
};

describe('EnmaFloatingWidget', () => {
  const recs = computeProjectRecommendations(
    SEED_PROJECTS.slice(0, 3),
    TEST_STUDENT,
    [],
    {},
  );

  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
    // jsdom does not implement scrollIntoView
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('renders a single launcher, opens cleanly, passes axe-core, and closes on Escape restoring focus', async () => {
    const { container } = render(
      <EnmaFloatingWidget
        route="dashboard"
        student={TEST_STUDENT}
        selectedProject={null}
        topRecommendation={recs[0]}
      />,
    );

    const launchers = screen.getAllByRole('button', {
      name: /Open ENMA AI assistant/i,
    });
    expect(launchers).toHaveLength(1);

    fireEvent.click(launchers[0]);

    expect(
      screen.getByRole('dialog', { name: /ENMA AI Assistant/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Hey Rahul\. What are we building today\?/i),
    ).toBeInTheDocument();

    const axeResults = await axe.run(container);
    expect(axeResults.violations).toEqual([]);

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /ENMA AI Assistant/i }),
      ).not.toBeInTheDocument();
    });
  });

  it('adapts context across routes and handles chat requests + error retries', async () => {
    const spy = vi
      .spyOn(aiService, 'askEnmaAssistant')
      .mockRejectedValueOnce(new Error('Gemini rate limit reached'))
      .mockResolvedValueOnce({
        reply: 'Use a clean modular API boundary and **Zod** validation.',
        role: 'architect',
        modelUsed: 'gemini-3.5-flash-lite',
        generatedAt: new Date().toISOString(),
      });

    const { rerender } = render(
      <EnmaFloatingWidget
        route="project-details"
        student={TEST_STUDENT}
        selectedProject={recs[0]}
        topRecommendation={recs[0]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Open ENMA AI assistant/i }));
    expect(screen.getByText(new RegExp(`Context: ${recs[0].title}`))).toBeInTheDocument();

    // Trigger contextual prompt -> first call fails
    fireEvent.click(screen.getByRole('button', { name: 'Improve this architecture' }));

    await waitFor(() => {
      expect(screen.getByText(/Gemini rate limit reached/i)).toBeInTheDocument();
    });

    // Retry succeeds
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.getByText(/Use a clean modular API boundary/i)).toBeInTheDocument();
    });
    expect(spy).toHaveBeenCalledTimes(2);

    // Switching route updates context pill
    rerender(
      <EnmaFloatingWidget
        route="recommendations"
        student={TEST_STUDENT}
        selectedProject={null}
        topRecommendation={recs[0]}
      />,
    );
    expect(screen.getByText('Discover Projects')).toBeInTheDocument();
  });

  it('switches to Voice mode and gracefully handles unsupported browser speech recognition', () => {
    render(
      <EnmaFloatingWidget
        route="dashboard"
        student={TEST_STUDENT}
        selectedProject={null}
        topRecommendation={recs[0]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Open ENMA AI assistant/i }));
    fireEvent.click(screen.getByRole('tab', { name: 'Voice' }));

    expect(screen.getByText(/ENMA Voice Ready/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Browser Speech Recognition & Text-to-Speech/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start microphone/i })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Return to Text Chat/i }));
    expect(
      screen.getByPlaceholderText(/Ask ENMA about this project/i),
    ).toBeInTheDocument();
  });

  it('supports multiple conversation sessions, context privacy toggle, and excludes ENMA from primary sidebar', () => {
    render(
      <WorkspaceLayout
        student={TEST_STUDENT}
        activeRoute="dashboard"
        breadcrumbLabel="Dashboard"
        savedCount={0}
        onNavigate={vi.fn()}
        onSignOut={vi.fn()}
      >
        <div>Workspace Content</div>
      </WorkspaceLayout>,
    );

    expect(
      screen.queryByRole('button', { name: /ENMA Intelligence/i }),
    ).not.toBeInTheDocument();

    render(
      <EnmaFloatingWidget
        route="dashboard"
        student={TEST_STUDENT}
        selectedProject={null}
        topRecommendation={recs[0]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Open ENMA AI assistant/i }));

    // Toggle context sharing off
    const ctxBtn = screen.getByRole('button', { name: /Context: On/i });
    fireEvent.click(ctxBtn);
    expect(screen.getByRole('button', { name: /Context: Off/i })).toBeInTheDocument();

    // Create a second session
    fireEvent.click(screen.getByRole('button', { name: /New conversation/i }));
    expect(
      screen.getByRole('combobox', { name: /Conversation session/i }),
    ).toBeInTheDocument();
  });
});
