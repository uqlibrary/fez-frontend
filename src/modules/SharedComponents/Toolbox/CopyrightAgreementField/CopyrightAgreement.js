import React from 'react';
import PropTypes from 'prop-types';
import Typography from '@mui/material/Typography';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';

export const CopyrightAgreement = ({
    isCopyrightAgreementAccepted,
    onChange,
    copyrightAgreement,
    disabled,
    copyrightAgreementFieldId,
}) => {
    const _handleChange = event => {
        onChange(event.target.checked ? 'on' : 'off');
    };
    const error = !isCopyrightAgreementAccepted;

    return (
        <FormControlLabel
            sx={{ alignItems: 'flex-start', margin: 0 }}
            disabled={disabled}
            control={
                <Checkbox
                    slotProps={{
                        input: {
                            'data-analyticsid': `${copyrightAgreementFieldId}-input`,
                            'data-testid': `${copyrightAgreementFieldId}-input`,
                            id: `${copyrightAgreementFieldId}-input`,
                            'aria-invalid': error,
                        },
                    }}
                    checked={isCopyrightAgreementAccepted}
                    onChange={_handleChange}
                    sx={{ color: error ? 'error.main' : undefined }}
                    tabIndex={0}
                />
            }
            label={
                <Typography
                    textAlign={'justify'}
                    fontSize={16}
                    fontWeight={300}
                    lineHeight={'24px'}
                    color={error ? 'error' : 'secondary'}
                    component="div"
                    id={`${copyrightAgreementFieldId}-label`}
                    data-testid={`${copyrightAgreementFieldId}-label`}
                >
                    {copyrightAgreement}
                </Typography>
            }
        />
    );
};

CopyrightAgreement.propTypes = {
    isCopyrightAgreementAccepted: PropTypes.bool,
    onChange: PropTypes.func,
    copyrightAgreement: PropTypes.node,
    disabled: PropTypes.bool,
    copyrightAgreementFieldId: PropTypes.string.isRequired,
};

export default React.memo(CopyrightAgreement);
