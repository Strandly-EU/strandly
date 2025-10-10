
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useEffect } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PersonalPage from '../PersonalPage';
import ProfessionalPage from '../ProfessionalPage';
import SpecialtiesPage from '../SpecialtiesPage';
import BioPage from '../BioPage';
import SignupPage from '../SignupPage';

vi.mock('@directus/sdk', () => ({
  createDirectus: vi.fn().mockReturnValue({
    with: vi.fn().mockReturnThis(),
    request: vi.fn().mockResolvedValue([{ id: 1, name: 'Braids' }, { id: 2, name: 'Weaves' }]),
  }),
  rest: vi.fn(),
  readItems: vi.fn(),
}));

vi.mock('@clerk/clerk-react', () => ({
  useSignUp: () => ({
    isLoaded: true,
    signUp: {
      create: vi.fn(),
      prepareEmailAddressVerification: vi.fn(),
      attemptEmailAddressVerification: vi.fn().mockResolvedValue({ status: 'complete', createdSessionId: 'session_123' }),
    },
    setActive: vi.fn(),
  }),
  SignUp: (props: { redirectUrl?: string }) => {
    useEffect(() => {
      // Simulate the redirect after signup
      if (props.redirectUrl) {
        window.location.href = props.redirectUrl;
      }
    }, [props.redirectUrl]);
    return <div>Clerk SignUp</div>;
  },
}));

describe('Stylist Onboarding Flow', () => {
  it('should save personal info to localStorage and navigate to professional page', () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

    render(
      <MemoryRouter initialEntries={['/onboarding/stylist/personal']}>
        <Routes>
          <Route path="/onboarding/stylist/personal" element={<PersonalPage />} />
          <Route path="/onboarding/stylist/professional" element={<ProfessionalPage />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'John' } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Doe' } });
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '1234567890' } });

    fireEvent.click(screen.getByText(/next/i));

    const firstCall = setItemSpy.mock.calls[0];
    const firstSavedData = JSON.parse(firstCall[1]);

    expect(firstSavedData).toEqual({ first_name: 'John', last_name: 'Doe', phone_number: '1234567890' });
    
    expect(screen.getByText(/professional information/i)).toBeInTheDocument();
  });

  it('should save professional info to localStorage and navigate to specialties page', () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    localStorage.setItem('stylistOnboardingData', JSON.stringify({ first_name: 'John', last_name: 'Doe', phone_number: '1234567890' }));

    render(
      <MemoryRouter initialEntries={['/onboarding/stylist/professional']}>
        <Routes>
          <Route path="/onboarding/stylist/professional" element={<ProfessionalPage />} />
          <Route path="/onboarding/stylist/specialties" element={<SpecialtiesPage />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/headline/i), { target: { value: 'Test Headline' } });
    fireEvent.change(screen.getByLabelText(/location/i), { target: { value: 'London, UK' } });
    fireEvent.change(screen.getByLabelText(/years of experience/i), { target: { value: '3-5 years' } });

    fireEvent.click(screen.getByText(/next/i));

    const lastCall = setItemSpy.mock.calls[setItemSpy.mock.calls.length - 1];
    const savedData = JSON.parse(lastCall[1]);

    expect(savedData).toEqual({
      first_name: 'John',
      last_name: 'Doe',
      phone_number: '1234567890',
      head_line: 'Test Headline',
      location: 'London, UK',
      experience: '3-5 years'
    });

    expect(screen.getByText(/specialties/i)).toBeInTheDocument();
  });

  it('should save specialties to localStorage and navigate to bio page', async () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    localStorage.setItem('stylistOnboardingData', JSON.stringify({ first_name: 'John', last_name: 'Doe' }));

    render(
      <MemoryRouter initialEntries={['/onboarding/stylist/specialties']}>
        <Routes>
          <Route path="/onboarding/stylist/specialties" element={<SpecialtiesPage />} />
          <Route path="/onboarding/stylist/bio" element={<BioPage />} />
        </Routes>
      </MemoryRouter>
    );

    await screen.findByText('Braids');

    fireEvent.click(screen.getByText('Braids'));

    fireEvent.click(screen.getByText(/next/i));

    const lastCall = setItemSpy.mock.calls[setItemSpy.mock.calls.length - 1];
    const savedData = JSON.parse(lastCall[1]);

    expect(savedData.specialties).toEqual([1]);

    expect(screen.getByText(/bio/i)).toBeInTheDocument();
  });

  it('should save bio to localStorage and navigate to signup page', () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    localStorage.setItem('stylistOnboardingData', JSON.stringify({ first_name: 'John', last_name: 'Doe' }));

    render(
      <MemoryRouter initialEntries={['/onboarding/stylist/bio']}>
        <Routes>
          <Route path="/onboarding/stylist/bio" element={<BioPage />} />
          <Route path="/onboarding/stylist/signup" element={<SignupPage />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/tell us about your experience/i), { target: { value: 'My bio' } });

    fireEvent.click(screen.getByText(/next/i));

    const lastCall = setItemSpy.mock.calls[setItemSpy.mock.calls.length - 1];
    const savedData = JSON.parse(lastCall[1]);

    expect(savedData.bio).toBe('My bio');

    expect(screen.getByText(/create your account/i)).toBeInTheDocument();
  });

  it('should render the Clerk SignUp component on the signup page', () => {
    localStorage.setItem('stylistOnboardingData', JSON.stringify({ first_name: 'John', last_name: 'Doe' }));

    render(
      <MemoryRouter initialEntries={['/onboarding/stylist/signup']}>
        <Routes>
          <Route path="/onboarding/stylist/signup" element={<SignupPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Clerk SignUp')).toBeInTheDocument();
  });
});
