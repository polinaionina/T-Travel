import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthForm } from './AuthForm';

describe('AuthForm', () => {
    it('renders title, description and submits', async () => {
        const handleSubmit = vi.fn((event) => event.preventDefault());
        render(
            <AuthForm
                title="Sign in"
                description="Enter your credentials"
                submitLabel="Continue"
                alternative={<span>No account?</span>}
                onSubmit={handleSubmit}
            >
                <input name="email" placeholder="Email" />
            </AuthForm>,
        );

        expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
        expect(screen.getByText(/enter your credentials/i)).toBeInTheDocument();
        expect(screen.getByText(/no account\?/i)).toBeInTheDocument();

        const submitButton = screen.getByRole('button', { name: /continue/i });
        await userEvent.click(submitButton);

        expect(handleSubmit).toHaveBeenCalledTimes(1);
    });

    it('disables submit button while submitting', () => {
        render(
            <AuthForm
                title="Sign in"
                description="Wait please"
                submitLabel="Loading"
                isSubmitting
                alternative={<span>Alt</span>}
                onSubmit={vi.fn()}
            />,
        );

        expect(screen.getByRole('button', { name: /loading/i })).toBeDisabled();
    });
});
