import React from 'react';
import { Field } from '../ReactHookForm';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Typography from '@mui/material/Typography';
import { default as locale } from './locale';
import { DecoratedField } from 'modules/SharedComponents/Toolbox/ReactHookForm/components/Controller';
import { FieldProps } from 'modules/SharedComponents/Toolbox/ReactHookForm/components/Field';

interface CommissionedResearchReportFieldProps extends Pick<FieldProps, 'control' | 'validate' | 'name'> {
    disabled?: boolean;
}

const CommissionedResearchReportField = ({
    control,
    disabled,
    validate,
    name = 'commissionedResearchReport',
}: CommissionedResearchReportFieldProps) => {
    const id = 'commissioned-research-report-field';
    const inputDataAttributes = {
        'data-analyticsid': `${id}-input`,
        'data-testid': `${id}-input`,
    };
    return (
        <Field
            name={name}
            control={control}
            disabled={disabled}
            validate={validate}
            data-testid="commissioned-research-report-field"
            component={({ disabled, value, state, ...props }: DecoratedField) => (
                <FormControlLabel
                    disabled={disabled}
                    control={
                        <Checkbox
                            {...props}
                            checked={!!value}
                            slotProps={{
                                input: {
                                    ...inputDataAttributes,
                                    id: `${id}-input`,
                                    'aria-invalid': !!state?.error,
                                },
                            }}
                            sx={{ color: state?.error ? 'error.main' : undefined }}
                        />
                    }
                    label={
                        <Typography
                            color={(!!state?.error && 'error') || 'secondary'}
                            data-testid={`${id}-${(state?.error && 'error') || 'label'}`}
                            id={`${id}-label`}
                        >
                            {locale.label}
                        </Typography>
                    }
                />
            )}
        />
    );
};

export default CommissionedResearchReportField;
