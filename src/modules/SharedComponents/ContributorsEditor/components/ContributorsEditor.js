import React, { PureComponent } from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import * as actions from 'actions';

import List from '@mui/material/List';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';

import ContributorRowHeader from './ContributorRowHeader';
import ContributorRow from './ContributorRow';
import ContributorForm from './ContributorForm';
import { Alert } from 'modules/SharedComponents/Toolbox/Alert';
import AuthorsListWithAffiliates from 'modules/Admin/components/authors/AuthorsListWithAffiliates';
import AuthorsList from 'modules/Admin/components/authors/AuthorsList';

import { diff } from 'deep-object-diff';
import { uniqWith } from 'lodash';
import { hasAtLeastOneItemSelected, isArrayDeeplyEqual } from '../../../../helpers/general';
import { locale } from 'locale';
import { MODE_FAMILY_NAME_FIRST, MODE_GIVEN_NAME_FIRST } from './NamesPopoverForm';

export class ContributorsEditor extends PureComponent {
    static propTypes = {
        author: PropTypes.object,
        canEdit: PropTypes.bool,
        forceSelectable: PropTypes.bool,
        classes: PropTypes.object,
        contributorEditorId: PropTypes.string.isRequired,
        disabled: PropTypes.bool,
        editMode: PropTypes.bool,
        hideDelete: PropTypes.bool,
        hideReorder: PropTypes.bool,
        value: PropTypes.any,
        isNtro: PropTypes.bool,
        isAdmin: PropTypes.bool,
        locale: PropTypes.object,
        state: PropTypes.object,
        onChange: PropTypes.func,
        required: PropTypes.bool,
        shouldHandleAffiliations: PropTypes.bool,
        showContributorAssignment: PropTypes.bool,
        showIdentifierLookup: PropTypes.bool,
        showRoleInput: PropTypes.bool,
        showExternalIdentifierInput: PropTypes.bool,
        defaultExternalIdentifierType: PropTypes.number,
        record: PropTypes.object,
        maintainSelected: PropTypes.bool,
        actions: PropTypes.any,
        useFormReducer: PropTypes.bool,
        scaleOfSignificance: PropTypes.array,
        hideNamesPopoverForm: PropTypes.bool,
        namesPopoverFormMode: PropTypes.oneOf([MODE_FAMILY_NAME_FIRST, MODE_GIVEN_NAME_FIRST]),
    };

    static defaultProps = {
        maintainSelected: false,
        canEdit: false,
        forceSelectable: false,
        editMode: false,
        hideDelete: false,
        hideReorder: false,
        isNtro: false,
        locale: {
            errorTitle: 'Error',
            errorMessage: 'Unable to add an item with the same identifier.',
        },
        shouldHandleAffiliations: false,
        showContributorAssignment: false,
        showIdentifierLookup: false,
        showRoleInput: false,
        showExternalIdentifierInput: false,
        defaultExternalIdentifierType: null,
        useFormReducer: false,
        scaleOfSignificance: [],
        hideNamesPopoverForm: false,
        namesPopoverFormMode: MODE_FAMILY_NAME_FIRST,
    };

    constructor(props) {
        super(props);
        const items = ContributorsEditor.getContributorsWithAffiliationsFromProps(props);
        this.state = {
            contributors: items,
            // previous values, used by getDerivedStateFromProps to detect changes
            prevContributors: items,
            prevValueJson: JSON.stringify(props.value),
            prevIsNtro: props.isNtro,
            prevScaleOfSignificance: props.scaleOfSignificance,
            // scale of significance list that needs to be synced to the form reducer, see componentDidUpdate
            scaleOfSignificanceToDispatch: null,
            error: this.props.required && !hasAtLeastOneItemSelected(items) && locale.validationErrors.authorRequired,
            errorMessage: '',
            isCurrentAuthorSelected: false,
            contributorIndexSelectedToEdit: null,
            scaleOfSignificance: ContributorsEditor.buildInitialScaleOfSignificance(props),
            locale: props.locale,
        };
        this.props.onChange?.(this.state.contributors);
    }

    static getDerivedStateFromProps(props, state) {
        const nextState = {
            prevIsNtro: props.isNtro,
            prevScaleOfSignificance: props.scaleOfSignificance,
        };
        let contributors = state.contributors;

        // Authors, not used by SoS
        const valueJson = JSON.stringify(props.value);
        if (valueJson !== state.prevValueJson) {
            contributors = ContributorsEditor.getContributorsWithAffiliationsFromProps(props);
            nextState.contributors = contributors;
            nextState.error =
                props.required && !hasAtLeastOneItemSelected(contributors) && locale.validationErrors.authorRequired;
            nextState.prevValueJson = valueJson;
        }
        nextState.prevContributors = contributors;

        // == SoS specific section
        if (props.isNtro === true && state.prevIsNtro !== props.isNtro) {
            nextState.scaleOfSignificance = ContributorsEditor.buildInitialScaleOfSignificance(props);
        } else if (props.useFormReducer) {
            const updated = diff(props.scaleOfSignificance, state.prevScaleOfSignificance);
            if (Object.keys(updated).length > 0) {
                nextState.scaleOfSignificance = props.scaleOfSignificance;
            } else if (contributors !== state.prevContributors) {
                const newSos = ContributorsEditor.handleSoSChange(
                    state.prevContributors,
                    contributors,
                    state.scaleOfSignificance,
                );
                if (newSos) {
                    nextState.scaleOfSignificance = newSos;
                    nextState.scaleOfSignificanceToDispatch = newSos;
                }
            }
        }
        // == End SoS specific section

        return nextState;
    }

    componentDidUpdate(prevProps, prevState) {
        // notify parent component when local state has been updated, eg contributors added/removed/reordered
        if (!isArrayDeeplyEqual(prevState?.contributors, this.state?.contributors)) {
            this.props.onChange?.(this.state.contributors);
        }

        if (this.state.scaleOfSignificanceToDispatch !== prevState.scaleOfSignificanceToDispatch) {
            this.props.actions.updateAdminScaleSignificance(this.state.scaleOfSignificanceToDispatch);
        }
    }

    static buildInitialScaleOfSignificance = props => {
        if (!props.isNtro) return [];

        const scaleOfSignificance = [];
        props.record?.fez_record_search_key_significance &&
            props.record?.fez_record_search_key_significance.length > 0 &&
            props.record?.fez_record_search_key_significance.map((item, index) => {
                // check here for the length of the significance vs the authors.
                /* istanbul ignore else */
                if (props.record?.fez_record_search_key_author.length >= index + 1) {
                    scaleOfSignificance[index] = {};
                    scaleOfSignificance[index].id = item.rek_significance_id;
                    scaleOfSignificance[index].key = item.rek_significance;
                    scaleOfSignificance[index].value = {
                        plainText:
                            props.record?.fez_record_search_key_creator_contribution_statement[index]
                                ?.rek_creator_contribution_statement || /* istanbul ignore next */ 'Missing',
                        htmlText:
                            props.record?.fez_record_search_key_creator_contribution_statement[index]
                                ?.rek_creator_contribution_statement || /* istanbul ignore next */ 'Missing',
                    };
                    scaleOfSignificance[index].author = {
                        rek_author_id:
                            props.record?.fez_record_search_key_author[index]?.rek_author_id ||
                            /* istanbul ignore next */ 0,
                        rek_author_pid:
                            props.record?.fez_record_search_key_author[index]?.rek_author_pid ||
                            /* istanbul ignore next */ null,
                        rek_author:
                            props.record?.fez_record_search_key_author[index]?.rek_author ||
                            /* istanbul ignore next */ null,
                        rek_author_order: index + 1,
                    };
                }
            });
        // create a default scale if there's no records in there.
        (!props.record?.fez_record_search_key_significance ||
            props.record?.fez_record_search_key_significance?.length === 0) &&
            props.record?.fez_record_search_key_author?.map((item, index) => {
                scaleOfSignificance[index] = {};
                scaleOfSignificance[index].id = 0;
                scaleOfSignificance[index].key = 0;
                scaleOfSignificance[index].value = {
                    plainText: 'Missing',
                    htmlText: 'Missing',
                };
                scaleOfSignificance[index].author = {
                    rek_author_id:
                        props.record?.fez_record_search_key_author[index]?.rek_author_id ||
                        /* istanbul ignore next */ 0,
                    rek_author_pid:
                        props.record?.fez_record_search_key_author[index]?.rek_author_pid ||
                        /* istanbul ignore next */ null,
                    rek_author:
                        props.record?.fez_record_search_key_author[index]?.rek_author ||
                        /* istanbul ignore next */ null,
                    rek_author_order: index + 1,
                };
            });
        return scaleOfSignificance;
    };

    static getContributorsFromProps = props => props.value || (props?.name && props?.value) || [];

    static getContributorsWithAffiliationsFromProps = props => {
        const authors = ContributorsEditor.getContributorsFromProps(props);
        if (authors.every(author => !!author.affiliations)) return authors;

        const affiliations = props.record?.fez_author_affiliation ?? [];
        return authors.map(author => {
            return {
                ...author,
                affiliations: affiliations.filter(affiliation => affiliation.af_author_id === author.aut_id),
            };
        });
    };

    addContributor = contributor => {
        const index =
            this.state.contributorIndexSelectedToEdit !== null
                ? this.state.contributorIndexSelectedToEdit
                : this.state.contributors.length;
        /* istanbul ignore else */
        if (index < this.state.contributors.length && this.props.canEdit) {
            const isEditedContributorAuthorIdInTheList =
                this.state.contributors.filter(
                    (item, itemIndex) =>
                        !!contributor.aut_id && item.aut_id === contributor.aut_id && index !== itemIndex,
                ).length > 0;
            if (isEditedContributorAuthorIdInTheList) {
                this.setState({
                    errorMessage: this.props.locale.errorMessage,
                });
                return;
            }
        } else if (
            this.state.contributors.filter(item => {
                return !!contributor.aut_id && item.aut_id === contributor.aut_id;
            }).length > 0
        ) {
            this.setState({
                errorMessage: this.props.locale.errorMessage,
            });
            return;
        }
        const isContributorACurrentAuthor = contributor.uqIdentifier === `${this.props.author?.aut_id}`;
        // if the contributor being updated is the author of the publication, we should keep its authorId
        const isUpdatingPublicationAuthor =
            this.props.canEdit &&
            contributor.selected &&
            parseInt(contributor.authorId, 10) === parseInt(this.props.author?.aut_id, 10);

        /* istanbul ignore next */
        this.setState({
            contributors: [
                ...this.state.contributors.slice(0, index).map(contrib => ({
                    ...contrib,
                    selected: isContributorACurrentAuthor ? false : contrib.selected,
                    ...(!this.props.isNtro ? { selected: contrib.selected } : {}),
                    authorId:
                        isContributorACurrentAuthor && contrib.authorId === this.props.author.aut_id
                            ? null
                            : contrib.authorId,
                })),
                {
                    ...contributor,
                    disabled:
                        this.props.editMode && !isContributorACurrentAuthor && !!parseInt(contributor.uqIdentifier, 10),
                    selected: !this.props.editMode && isContributorACurrentAuthor,
                    ...(!this.props.isNtro ? { selected: contributor.selected } : {}),
                    authorId:
                        isContributorACurrentAuthor || isUpdatingPublicationAuthor ? this.props.author.aut_id : null,
                    required: contributor.required || false,
                },
                ...this.state.contributors.slice(index + 1).map(contrib => ({
                    ...contrib,
                    selected: isContributorACurrentAuthor ? false : contrib.selected,
                    ...(!this.props.isNtro ? { selected: contrib.selected } : {}),
                    authorId:
                        isContributorACurrentAuthor && contrib.authorId === this.props.author.aut_id
                            ? null
                            : contrib.authorId,
                })),
            ],
            errorMessage: '',
            isCurrentAuthorSelected: this.state.isCurrentAuthorSelected || isContributorACurrentAuthor,
            contributorIndexSelectedToEdit: null,
        });
    };

    moveUpContributor = (contributor, index) => {
        /* istanbul ignore next */
        if (index === 0) return;
        const nextContributor = this.state.contributors[index - 1];
        this.setState({
            contributors: [
                ...this.state.contributors.slice(0, index - 1),
                contributor,
                nextContributor,
                ...this.state.contributors.slice(index + 1),
            ],
        });
    };

    moveDownContributor = (contributor, index) => {
        /* istanbul ignore next */
        if (index === this.state.contributors.length - 1) return;
        const nextContributor = this.state.contributors[index + 1];
        this.setState({
            contributors: [
                ...this.state.contributors.slice(0, index),
                nextContributor,
                contributor,
                ...this.state.contributors.slice(index + 2),
            ],
        });
    };

    deleteContributor = (contributor, index) => {
        this.setState({
            contributors: this.state.contributors.filter((_, i) => i !== index),
            isCurrentAuthorSelected:
                this.state.isCurrentAuthorSelected &&
                this.props.author &&
                contributor.aut_id !== this.props.author.aut_id,
        });
    };

    deleteAllContributors = () => {
        this.setState({
            contributors: [],
            isCurrentAuthorSelected: false,
        });
    };

    assignContributor = index => {
        const newContributors =
            (!this.state.isCurrentAuthorSelected &&
                this.state.contributors.map((item, itemIndex) => ({
                    ...item,
                    selected: !item.selected && index === itemIndex,
                    authorId: (!item.selected && index === itemIndex && this.props.author?.aut_id) || null,
                }))) ||
            /* istanbul ignore next */ this.state.contributors;

        this.setState({
            contributors: newContributors,
        });
    };

    selectContributor = index => {
        this.setState(prevState => ({
            contributors: prevState.contributors.map((contributor, itemIndex) => ({
                ...contributor,
                ...(!this.props.maintainSelected ? { selected: index === itemIndex } : {}),
                // selected: index === itemIndex,
            })),
            contributorIndexSelectedToEdit: index,
        }));
    };

    renderContributorRows = () => {
        const {
            contributorEditorId,
            canEdit,
            forceSelectable,
            disabled,
            hideDelete,
            hideReorder,
            locale,
            showContributorAssignment,
            showIdentifierLookup,
            showRoleInput,
        } = this.props;

        const { contributors, isCurrentAuthorSelected } = this.state;
        return contributors.map((contributor, index) => (
            <ContributorRow
                {...(locale.row || {})}
                canEdit={canEdit}
                canMoveDown={index !== contributors.length - 1}
                canMoveUp={index !== 0}
                contributor={contributor}
                disabled={disabled}
                hideDelete={hideDelete}
                hideReorder={hideReorder}
                index={index}
                className={'ContributorRow'}
                key={`ContributorRow_${index}`}
                onSelect={!canEdit || forceSelectable ? this.assignContributor : null}
                onEdit={this.selectContributor}
                onDelete={this.deleteContributor}
                onMoveDown={this.moveDownContributor}
                onMoveUp={this.moveUpContributor}
                required={contributor.required}
                enableSelect={(showContributorAssignment && !isCurrentAuthorSelected) || forceSelectable}
                showIdentifierLookup={showIdentifierLookup}
                showRoleInput={showRoleInput}
                contributorRowId={`${contributorEditorId}-list-row`}
            />
        ));
    };

    renderContributorForm = (editProps, errorDescriptionId) => {
        const { contributorIndexSelectedToEdit } = this.state;
        const contributor = this.state.contributors[contributorIndexSelectedToEdit];
        const formProps = {
            ...this.props,
            ...editProps,
            isContributorAssigned: !!this.state.contributors.length,
            locale: (this.props.locale.form || {}).locale,
            contributor,
            displayCancel: this.props.canEdit, // admin can cancel and clear the edit form
            canEdit: this.props.canEdit,
            namesPopoverFormMode: this.props.namesPopoverFormMode,
        };
        return (
            <ContributorForm
                key={
                    this.state.contributorIndexSelectedToEdit !== null && this.state.contributorIndexSelectedToEdit >= 0
                        ? `contributor-form-edit-${this.state.contributorIndexSelectedToEdit}`
                        : 'contributor-form-add'
                }
                onSubmit={this.addContributor}
                contributorFormId={this.props.contributorEditorId}
                {...formProps}
                errorDescriptionId={errorDescriptionId}
            />
        );
    };

    /**
     * @returns the updated scale of significance list, or null if the contributors haven't changed
     */
    static handleSoSChange = (oldContribs, newContribs, currentSoS) => {
        const updated = diff(oldContribs, newContribs);
        if (Object.keys(updated).length < 1) {
            return null;
        } else {
            // First check for length changes - that means either a new contrib is added, or one is deleted.
            // Check if one is Added.
            let newList = [];
            if (oldContribs.length < newContribs.length) {
                // Add a SoS to the list.
                const newItem = {
                    id: 0,
                    key: 0,
                    value: {
                        plainText: 'Missing',
                        htmlText: 'Missing',
                    },
                    author: {
                        rek_author: newContribs[newContribs.length - 1].nameAsPublished,
                    },
                };
                if (newContribs.length > 1) {
                    newList = [...currentSoS, newItem];
                } else if (currentSoS?.length === 0) {
                    newList = [newItem]; // reset newList if incoming SoS value is not populated
                } else {
                    newList = currentSoS; // otherwise reset to incoming SoS prop value
                }
            } else if (oldContribs.length > newContribs.length) {
                let found = false;
                newList = [...currentSoS];
                oldContribs.map((contributor, index) => {
                    if (!found && JSON.stringify(contributor) !== JSON.stringify(newContribs[index])) {
                        newList.splice(index, 1);
                        found = true;
                    }
                });
            } else {
                const changedIndexes = [];
                const scaleOfSignificance = [...currentSoS];
                currentSoS.length > 0 &&
                    newContribs.length === currentSoS.length &&
                    newContribs.map((contrib, index) => {
                        if (contrib.nameAsPublished !== currentSoS[index].author.rek_author) {
                            changedIndexes.push(index);
                        }
                    });

                if (changedIndexes.length === 1) {
                    // Its a name change - no order change
                    scaleOfSignificance[changedIndexes[0]].author.rek_author =
                        newContribs[changedIndexes[0]].nameAsPublished;
                }
                if (changedIndexes.length === 2) {
                    // It's an order change

                    scaleOfSignificance[changedIndexes[0]] = currentSoS[changedIndexes[1]];
                    scaleOfSignificance[changedIndexes[1]] = currentSoS[changedIndexes[0]];
                }

                newList = scaleOfSignificance;
            }
            const dedupedList = uniqWith(newList, (a, b) => a.author.rek_author === b.author.rek_author);
            return dedupedList;
        }
    };

    handleAuthorsListChange = contributors => {
        this.setState({
            contributors,
        });
    };

    render() {
        const {
            contributorEditorId,
            disabled,
            canEdit,
            editMode,
            hideDelete,
            isNtro,
            isAdmin,
            state,
            showContributorAssignment,
            showIdentifierLookup,
            showRoleInput,
            showExternalIdentifierInput,
            defaultExternalIdentifierType,
            useFormReducer,
        } = this.props;

        const { contributors, errorMessage, contributorIndexSelectedToEdit } = this.state;

        let error = state?.error || this.state.error;
        if (!!state?.error?.props) {
            error = React.Children.map(state.error.props.children, (child, index) => {
                return child.type ? React.cloneElement(child, { key: index }) : child;
            });
        }
        const errorDescriptionId = error ? `${contributorEditorId}-error` : undefined;

        if (isAdmin) {
            return this.props.shouldHandleAffiliations ? (
                <AuthorsListWithAffiliates
                    contributorEditorId={contributorEditorId}
                    disabled={disabled}
                    list={contributors}
                    onChange={this.handleAuthorsListChange}
                    showRoleInput={showRoleInput}
                    showExternalIdentifierInput={showExternalIdentifierInput}
                    defaultExternalIdentifierType={defaultExternalIdentifierType}
                    locale={this.state.locale}
                    isNtro={isNtro}
                    useFormReducer={useFormReducer}
                />
            ) : (
                <AuthorsList
                    contributorEditorId={contributorEditorId}
                    disabled={disabled}
                    list={contributors}
                    onChange={this.handleAuthorsListChange}
                    showRoleInput={showRoleInput}
                    showExternalIdentifierInput={showExternalIdentifierInput}
                    defaultExternalIdentifierType={defaultExternalIdentifierType}
                    locale={this.state.locale}
                    isNtro={isNtro}
                    useFormReducer={useFormReducer}
                />
            );
        }

        return (
            <div className={'contributorEditor'} id={`${contributorEditorId}-list-editor`}>
                <Grid container spacing={1}>
                    {errorMessage && (
                        <Grid size={12}>
                            <Alert title={this.props.locale.errorTitle} message={errorMessage} type="warning" />
                        </Grid>
                    )}
                    {!editMode && <Grid size={12}>{this.renderContributorForm({}, errorDescriptionId)}</Grid>}
                </Grid>
                {contributors.length > 0 && (
                    <Grid container spacing={1}>
                        <Grid size={12}>
                            <List style={{ marginBottom: 0 }}>
                                <ContributorRowHeader
                                    {...(this.props.locale.header || {})}
                                    disabled={disabled}
                                    canEdit={canEdit}
                                    hideDelete={hideDelete}
                                    isInfinite={contributors.length > 20}
                                    isNtro={isNtro}
                                    onDeleteAll={this.deleteAllContributors}
                                    showContributorAssignment={showContributorAssignment}
                                    showIdentifierLookup={showIdentifierLookup}
                                    showRoleInput={showRoleInput}
                                />
                            </List>
                            <List
                                id={`${contributorEditorId}-list`}
                                data-analyticsid={`${contributorEditorId}-list`}
                                data-testid={`${contributorEditorId}-list`}
                                sx={theme => ({
                                    width: '100%',
                                    margin: '0',
                                    maxHeight: '225px',
                                    overflowX: 'hidden',
                                    overflowY: 'hidden',
                                    marginBottom: 2,
                                    [theme.breakpoints.down('md')]: {
                                        overflowY: 'scroll',
                                    },
                                    ...(contributors.length > 3 && { overflowY: 'scroll' }),
                                })}
                                classes={{
                                    root: 'ContributorList',
                                }}
                            >
                                {this.renderContributorRows()}
                            </List>
                            {editMode && contributorIndexSelectedToEdit !== null && (
                                <div style={{ marginTop: 24 }}>
                                    {this.renderContributorForm(
                                        {
                                            disableNameAsPublished: true,
                                            enableUqIdentifierOnAffiliationChange: false,
                                        },
                                        errorDescriptionId,
                                    )}
                                </div>
                            )}
                        </Grid>
                    </Grid>
                )}
                {error && (
                    <Typography
                        color="error"
                        variant="caption"
                        id={errorDescriptionId}
                        data-testid={`${contributorEditorId}-error`}
                    >
                        {error}
                    </Typography>
                )}
            </div>
        );
    }
}

export const mapStateToProps = state => ({
    author: state && state.get('accountReducer') ? state.get('accountReducer').author : null,
    record: state && state.get('viewRecordReducer') ? state.get('viewRecordReducer').recordToView : null,
    ...(state && state.get('adminScaleOfSignificanceReducer') ? state.get('adminScaleOfSignificanceReducer') : null),
});

function mapDispatchToProps(dispatch) {
    return {
        actions: bindActionCreators(actions, dispatch),
    };
}

export default connect(mapStateToProps, mapDispatchToProps)(ContributorsEditor);
