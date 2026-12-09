import React, { useState, useEffect, useCallback, useRef } from 'react';
import PropTypes from 'prop-types';

import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';

import { TextField } from 'modules/SharedComponents/Toolbox/TextField';
import { UqIdField, RoleField } from 'modules/SharedComponents/LookupFields';

import OrgAffiliationTypeSelector from './OrgAffiliationTypeSelector';
import NonUqOrgAffiliationFormSection from './NonUqOrgAffiliationFormSection';
import NamesPopoverForm, { MODE_FAMILY_NAME_FIRST, MODE_GIVEN_NAME_FIRST } from './NamesPopoverForm';
import { default as globalLocale } from 'locale/global';
import { validation } from 'config';

import {
    AFFILIATION_TYPE_NOT_UQ,
    AFFILIATION_TYPE_UQ,
    DATA_COLLECTION_CREATOR_ROLES,
    ORG_TYPE_ID_UNIVERSITY,
} from 'config/general';

const initialContributorState = {
    nameAsPublished: '',
    creatorRole: '',
    uqIdentifier: '',
    orgaff: '',
    orgtype: '',
    affiliation: '',
    uqUsername: '',
};

export const ContributorForm = ({
    canEdit = false,
    hideUqIDFields = false,
    contributor: initialContributor = initialContributorState,
    contributorFormId,
    disabled,
    disableNameAsPublished = false,
    displayCancel = false,
    errorDescriptionId,
    isContributorAssigned,
    isNtro,
    locale = {
        nameAsPublishedLabel: 'Name as published',
        nameAsPublishedHint: 'Enter the name exactly as published',
        creatorRoleLabel: 'Creator role',
        creatorRoleHint: 'Role of the creator in relation to the dataset',
        identifierLabel: 'UQ identifier (if available)',
        addButton: 'Add author',
        descriptionStep1: (
            <div>
                <span className="authorSteps">Step 1 of 2</span>- Please <b>add to a list of contributors below</b>, in
                the format and order that they are published.
            </div>
        ),
        descriptionStep1NoStep2: (
            <div>
                Please <b>add to a list of contributors below</b>, in the format and order that they are published.
            </div>
        ),
    },
    onSubmit,
    required = false,
    showContributorAssignment,
    showIdentifierLookup: initialShowIdentifierLookup,
    showRoleInput = false,
    hideNamesPopoverForm = false,
    namesPopoverFormMode = MODE_FAMILY_NAME_FIRST,
}) => {
    const [contributor, setContributor] = useState({ ...initialContributorState, ...initialContributor });
    const [clearRoleInput, setClearRoleInput] = useState(true);
    const [showIdentifierLookup, setShowIdentifierLookup] = useState(initialShowIdentifierLookup);
    const [uqIdentifierUpdatedFlag, setUqIdentifierUpdatedFlag] = useState(false);
    const [isEditFormClean, setIsEditFormClean] = useState(!!initialContributor.nameAsPublished);
    const namesFormRef = useRef(null);

    const resetInternalState = useCallback(() => {
        setContributor(initialContributor);
        setClearRoleInput(true);
        setShowIdentifierLookup(initialShowIdentifierLookup);
    }, [initialContributor, initialShowIdentifierLookup, setContributor]);

    const _onSubmit = useCallback(
        event => {
            // add contributor if user hits 'enter' key on input field
            if (
                disabled ||
                (event &&
                    event.key &&
                    (event.key !== 'Enter' ||
                        !contributor.nameAsPublished ||
                        contributor.nameAsPublished.trim().length === 0 ||
                        (showRoleInput && contributor.creatorRole.length === 0) ||
                        (contributor.affiliation === AFFILIATION_TYPE_NOT_UQ &&
                            contributor.orgaff.trim().length === 0 &&
                            contributor.orgtype.trim().length === 0)))
            ) {
                return;
            }

            // pass on the selected contributor
            onSubmit({
                ...contributor,
                orgtype:
                    (contributor.affiliation === AFFILIATION_TYPE_UQ && ORG_TYPE_ID_UNIVERSITY) || contributor.orgtype,
                orgaff:
                    (contributor.affiliation === AFFILIATION_TYPE_UQ && globalLocale.global.orgTitle) ||
                    contributor.orgaff,
                required: false,
            });

            // reset internal state
            resetInternalState();
        },
        [contributor, disabled, onSubmit, resetInternalState, showRoleInput],
    );

    const _onCancel = () => {
        initialContributor.nameAsPublished && onSubmit({ ...initialContributor });
        resetInternalState();
    };

    const _onNameChanged = event => {
        const nameAsPublished = event.target.value;
        setContributor({ ...contributor, nameAsPublished });
        setClearRoleInput(true);
    };

    const _onRoleChanged = value => {
        setContributor({ ...contributor, creatorRole: value });
        setClearRoleInput(DATA_COLLECTION_CREATOR_ROLES.some(role => role.value === value));
        setIsEditFormClean(false);
    };

    const _onUQIdentifierSelected = selectedItem => {
        setContributor({
            ...contributor,
            nameAsPublished:
                contributor.nameAsPublished ||
                (selectedItem && selectedItem.aut_lname && `${selectedItem.aut_lname}, ${selectedItem.aut_fname}`),
            uqIdentifier: `${selectedItem.aut_id}`,
            orgaff:
                (contributor.affiliation !== AFFILIATION_TYPE_NOT_UQ && globalLocale.global.orgTitle) ||
                contributor.orgaff,
            orgtype:
                (contributor.affiliation !== AFFILIATION_TYPE_NOT_UQ && ORG_TYPE_ID_UNIVERSITY) || contributor.orgtype,
            uqUsername: `${
                selectedItem.aut_org_username || selectedItem.aut_student_username || selectedItem.aut_ref_num
            } - ${selectedItem.aut_id}`,
            ...selectedItem,
        });
        setUqIdentifierUpdatedFlag(true);
        setIsEditFormClean(false);
    };

    const _onUQIdentifierCleared = () => {
        setContributor({
            nameAsPublished: initialContributor.nameAsPublished,
            creatorRole: contributor.creatorRole,
            orgaff: 'Missing',
            orgtype: '',
            uqIdentifier: '0',
            uqUsername: '',
            affiliation: '',
        });
        setUqIdentifierUpdatedFlag(true);
        setIsEditFormClean(false);
    };

    const handleAffiliationChange = event => {
        setContributor({
            ...contributor,
            affiliation: event.target.value,
        });
    };

    const handleOrgAffliationChange = event => {
        setContributor({
            ...contributor,
            orgaff: event.target.value,
        });
    };

    const handleOrgTypeChange = event => {
        setContributor({
            ...contributor,
            orgtype: event.target.value,
        });
    };

    const description = showContributorAssignment ? locale.descriptionStep1 : locale.descriptionStep1NoStep2;
    const buttonDisabled =
        disabled ||
        (contributor.nameAsPublished || '').trim().length === 0 ||
        (showRoleInput && contributor.creatorRole.length === 0) ||
        (isNtro &&
            contributor.affiliation === AFFILIATION_TYPE_NOT_UQ &&
            (contributor.orgaff.trim().length === 0 || contributor.orgtype.trim().length === 0));
    const addButtonLabel = canEdit && !!initialContributor.nameAsPublished ? 'Change Details' : locale.addButton;

    useEffect(() => {
        if (
            uqIdentifierUpdatedFlag &&
            ((!canEdit && !showRoleInput) ||
                (canEdit && !isNtro && !showRoleInput) ||
                (canEdit && isNtro && contributor.affiliation !== AFFILIATION_TYPE_NOT_UQ))
        ) {
            _onSubmit();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [canEdit, showRoleInput, uqIdentifierUpdatedFlag]);

    useEffect(() => {
        if (
            !isEditFormClean &&
            contributor.nameAsPublished.trim().length !== 0 &&
            contributor.creatorRole !== '' &&
            DATA_COLLECTION_CREATOR_ROLES.some(role => role.value === contributor.creatorRole)
        ) {
            _onSubmit();
        }
    }, [_onSubmit, contributor.creatorRole, contributor.nameAsPublished, isEditFormClean]);

    const isValid = value => !validation.isEmpty(value.trim()) && !validation.maxLength255Validator(value.trim());

    const openNamesForm = event => namesFormRef.current.open(event, contributor?.nameAsPublished);

    const renderNameField = props => {
        const nameHasError =
            !isContributorAssigned &&
            (isNtro ? contributor.affiliation !== '' : !!required) &&
            !isValid(contributor.nameAsPublished);
        const nameErrorText = nameHasError ? validation.maxLength255Validator(contributor.nameAsPublished) : undefined;
        const inputProps = errorDescriptionId
            ? {
                  ...props?.inputProps,
                  'aria-describedby': [
                      props?.inputProps?.['aria-describedby'],
                      nameErrorText &&
                          `${contributorFormId ?? (locale.nameAsPublishedFieldId || 'name-as-published')}-helper-text`,
                      errorDescriptionId,
                  ]
                      .filter(Boolean)
                      .join(' '),
              }
            : props?.inputProps;

        return (
            <TextField
                {...props}
                inputProps={inputProps}
                fullWidth
                id={locale.nameAsPublishedFieldId || 'name-as-published'}
                textFieldId={contributorFormId}
                label={locale.nameAsPublishedLabel}
                placeholder={locale.nameAsPublishedHint}
                value={contributor.nameAsPublished}
                onChange={_onNameChanged}
                onKeyDown={_onSubmit}
                disabled={disabled || disableNameAsPublished || (!canEdit && isNtro && contributor.affiliation === '')}
                required={required}
                autoComplete="off"
                error={nameHasError}
                errorText={nameErrorText}
            />
        );
    };

    const renderUqIdField = () => {
        const prefilledSearch = !!contributor && contributor.uqIdentifier === '0';
        if (prefilledSearch) {
            contributor.uqUsername = contributor.nameAsPublished;
        }
        return (
            <UqIdField
                disabled={disabled || (!canEdit && (contributor.nameAsPublished || '').trim().length === 0)}
                floatingLabelText="UQ Author ID"
                hintText="Type UQ author name to search"
                uqIdFieldId={`${contributorFormId}-aut-id`}
                key={!!contributor.uqIdentifier ? contributor.uqIdentifier : contributor.uqUsername || 'aut-id'}
                onChange={_onUQIdentifierSelected}
                onClear={_onUQIdentifierCleared}
                value={contributor.uqUsername || contributor.uqIdentifier || ''}
                prefilledSearch={prefilledSearch}
            />
        );
    };

    return (
        <React.Fragment>
            {description}
            <Grid container spacing={1} style={{ marginTop: 8 }} id="contributorForm">
                {isNtro && (
                    <Grid size={{ xs: 12, sm: 2 }}>
                        <OrgAffiliationTypeSelector
                            affiliation={contributor.affiliation}
                            onAffiliationChange={handleAffiliationChange}
                            error={required && !contributor.affiliation && !isContributorAssigned}
                            errorDescriptionId={errorDescriptionId}
                            disabled={disabled}
                        />
                    </Grid>
                )}
                <Grid size={{ xs: 12, sm: 'grow' }}>
                    {!hideNamesPopoverForm && (
                        <>
                            <NamesPopoverForm
                                id={contributorFormId}
                                ref={namesFormRef}
                                onClose={value => setContributor({ ...contributor, nameAsPublished: value })}
                                isEditing={contributor?.selected}
                                mode={namesPopoverFormMode}
                            />
                            {renderNameField({
                                inputProps: {
                                    readOnly: true,
                                    style: { cursor: 'pointer', paddingLeft: 4 },
                                },
                                style: {
                                    borderStyle: 'solid',
                                    borderWidth: 2,
                                    borderColor: '#e5e5e5',
                                    borderRadius: 4,
                                    backgroundColor: '#efefef',
                                },
                                sx: {
                                    '& .MuiInputLabel-root': {
                                        left: 4,
                                    },
                                },
                                onClick: openNamesForm,
                            })}
                        </>
                    )}
                    {hideNamesPopoverForm && renderNameField()}
                </Grid>
                {(((showIdentifierLookup || isNtro) &&
                    (!contributor.affiliation || contributor.affiliation === AFFILIATION_TYPE_UQ)) ||
                    (!isNtro && canEdit && !hideUqIDFields) ||
                    (showIdentifierLookup && canEdit)) && <Grid size={{ xs: 12, sm: 3 }}>{renderUqIdField()}</Grid>}
                {showRoleInput && (
                    <Grid size={{ xs: 12, sm: 12, md: (showIdentifierLookup && 3) || 5 }}>
                        <RoleField
                            fullWidth
                            key={`role-input-${(contributor.nameAsPublished || '').trim().length === 0}`}
                            id="creator-role-field"
                            floatingLabelText={locale.creatorRoleLabel}
                            hintText={locale.creatorRoleHint}
                            onChange={_onRoleChanged}
                            disabled={disabled || contributor.nameAsPublished.trim().length === 0}
                            required={required}
                            autoComplete="off"
                            allowFreeText
                            error={
                                contributor.nameAsPublished.trim().length === 0
                                    ? false
                                    : contributor.creatorRole.trim().length === 0
                            }
                            value={contributor.creatorRole}
                            clearInput={clearRoleInput}
                        />
                    </Grid>
                )}
                {isNtro && contributor.affiliation === AFFILIATION_TYPE_NOT_UQ && (
                    <Grid size={12}>
                        <NonUqOrgAffiliationFormSection
                            orgAffiliation={contributor.orgaff || ''}
                            orgType={contributor.orgtype || ''}
                            onOrgAffiliationChange={handleOrgAffliationChange}
                            onOrgTypeChange={handleOrgTypeChange}
                            disableAffiliationEdit={disabled}
                            disableOrgTypeEdit={disabled}
                            orgAffiliationError={contributor.orgaff === ''}
                            orgAffiliationTypeError={contributor.orgtype === ''}
                            fullWidthFields
                        />
                    </Grid>
                )}
            </Grid>
            <Grid container spacing={1} style={{ marginTop: 8 }}>
                <Grid size={displayCancel ? 6 : 12} style={{ marginBottom: 8 }}>
                    <Button
                        variant="contained"
                        fullWidth
                        color="primary"
                        disabled={buttonDisabled || !isValid(contributor.nameAsPublished)}
                        onClick={_onSubmit}
                        id={`${contributorFormId}-add`}
                        data-analyticsid={`${contributorFormId}-add`}
                        data-testid={`${contributorFormId}-add`}
                        sx={theme => ({
                            [theme.breakpoints.down('sm')]: {
                                height: '100%',
                            },
                        })}
                    >
                        {addButtonLabel}
                    </Button>
                </Grid>
                {displayCancel && (
                    <Grid size={6} style={{ marginBottom: 8 }}>
                        <Button
                            variant="contained"
                            fullWidth
                            color="primary"
                            disabled={!contributor.nameAsPublished}
                            onClick={_onCancel}
                            id={`${contributorFormId}-cancel`}
                            data-analyticsid={`${contributorFormId}-cancel`}
                            data-testid={`${contributorFormId}-cancel`}
                            sx={theme => ({
                                [theme.breakpoints.down('sm')]: {
                                    height: '100%',
                                },
                            })}
                        >
                            {locale.cancelButton || 'Cancel'}
                        </Button>
                    </Grid>
                )}
            </Grid>
        </React.Fragment>
    );
};

ContributorForm.propTypes = {
    canEdit: PropTypes.bool,
    hideUqIDFields: PropTypes.bool,
    contributor: PropTypes.object,
    contributorFormId: PropTypes.string,
    disabled: PropTypes.bool,
    disableNameAsPublished: PropTypes.bool,
    displayCancel: PropTypes.bool,
    errorDescriptionId: PropTypes.string,
    isContributorAssigned: PropTypes.bool,
    isNtro: PropTypes.bool,
    locale: PropTypes.object,
    onSubmit: PropTypes.func.isRequired,
    required: PropTypes.bool,
    showContributorAssignment: PropTypes.bool,
    showIdentifierLookup: PropTypes.bool,
    showRoleInput: PropTypes.bool,
    hideNamesPopoverForm: PropTypes.bool,
    namesPopoverFormMode: PropTypes.oneOf([MODE_FAMILY_NAME_FIRST, MODE_GIVEN_NAME_FIRST]),
};

export default ContributorForm;
