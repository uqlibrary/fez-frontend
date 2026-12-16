import React, { useState, useEffect, useRef, useMemo } from 'react';
import PropTypes from 'prop-types';
import ListRowHeader from './ListRowHeader';
import ListRow from './ListRow';
import { GenericTemplate } from './GenericTemplate';

import FormHelperText from '@mui/material/FormHelperText';
import { isArrayDeeplyEqual } from '../../../../../helpers/general';

export const mapValueToList = (key, valueAsJson) =>
    valueAsJson ? valueAsJson.map(item => item[key]) : /* istanbul ignore next */ [];

export const DEFAULT_LOCALE = {
    form: {
        locale: {
            inputFieldLabel: 'NoLabel',
        },
    },
};
export const DEFAULT_SEARCH_KEY = {
    value: 'rek_value',
    order: 'rek_order',
};
export const DEFAULT_TRANSFORM = (searchKey, item, index) => ({
    [searchKey.value]: item,
    [searchKey.order]: index + 1,
});
export const DEFAULT_ITEM_SELECTED_TO_EDIT = (list, index) => list[index] || null;
export const DEFAULT_ON_ADD_ITEM = state => state;
export const DEFAULT_NORMALISER = value => value;

const ListEditor = ({
    formComponent: FormComponent,
    inputField,
    className,
    isValid,
    disabled,
    onChange,
    error,
    errorText,
    remindToAdd,
    maxInputLength,
    category,
    listEditorId,
    required = false,
    scrollList = false,
    scrollListHeight = 250,
    canEdit = false,
    hideReorder = false,
    distinctOnly = false,
    maxCount = 0,
    rowItemTemplate = GenericTemplate,
    searchKey = DEFAULT_SEARCH_KEY,
    locale = DEFAULT_LOCALE,
    transformFunction = DEFAULT_TRANSFORM,
    getItemSelectedToEdit = DEFAULT_ITEM_SELECTED_TO_EDIT,
    onAddItem = DEFAULT_ON_ADD_ITEM,
    inputNormalizer = DEFAULT_NORMALISER,
    ...props
}) => {
    const value = props?.value;
    const [itemList, setItemList] = useState(() => mapValueToList(searchKey?.value, value));
    const [itemIndexSelectedToEdit, setItemIndexSelectedToEdit] = useState(null);

    const [prevValueJson, setPrevValueJson] = useState(JSON.stringify(props.value || ''));
    const prevItemList = useRef(itemList);

    const transformedList = useMemo(
        () => itemList.map((item, i) => transformFunction(searchKey, item, i)),
        [itemList, transformFunction, searchKey],
    );
    const transformedState = useMemo(() => JSON.stringify(transformedList), [transformedList]);

    // replaces getDerivedStateFromProps
    const valueJson = JSON.stringify(value || '');
    if (valueJson !== prevValueJson) {
        setPrevValueJson(valueJson);
        // ignore the parent echoing back the value we just emitted via onChange
        if (valueJson !== transformedState) {
            setItemList(mapValueToList(searchKey?.value, value));
        }
    }

    useEffect(() => {
        if (onChange && !isArrayDeeplyEqual(prevItemList.current, itemList)) {
            onChange(transformedList);
        }
        prevItemList.current = itemList;
    }, [itemList, transformedList, onChange]);

    /**
     *  if item is not selected to edit
     *      then check for existing key/id in the list
     *  else
     *      check for existing key/id & value both
     *
     * @param item object
     * @param list array
     * @returns bool
     */
    const isItemInTheList = (item, list) => {
        if ((!!item.key && !!item.value) || (!!item.id && !!item.value)) {
            if (itemIndexSelectedToEdit === null) {
                return (
                    list.filter(listItem => {
                        return (
                            (!!listItem.key && listItem.key === item.key) || (!!listItem.id && listItem.id === item.id)
                        );
                    }).length > 0
                );
            } else {
                return (
                    list.filter(listItem => {
                        return (
                            (!!listItem.key &&
                                listItem.key === item.key &&
                                !!listItem.value &&
                                listItem.value === item.value) ||
                            (!!listItem.id &&
                                listItem.id === item.id &&
                                !!listItem.value &&
                                listItem.value === item.value)
                        );
                    }).length > 0
                );
            }
        } else {
            return list.indexOf(item) !== -1;
        }
    };

    const addItem = item => {
        if (
            !!item &&
            (maxCount === 0 || itemList.length < maxCount) &&
            ((distinctOnly && !isItemInTheList(item, itemList)) || (!distinctOnly && itemList.indexOf(item) === -1))
        ) {
            let newState = {};
            // If when the item is submitted, there is no maxCount,
            // it's not exceeding the maxCount, is distinct and isn't already in the list...
            if ((!!item.key && !!item.value) || (!!item.id && !!item.value)) {
                // Item is an object with {key: 'something', value: 'something'} - as per FoR codes
                // OR item is an object with {id: 'PID:1234', value: 'Label'} - as per related datasets
                if (itemIndexSelectedToEdit !== null && itemIndexSelectedToEdit > -1) {
                    newState = {
                        itemList: [
                            ...itemList.slice(0, itemIndexSelectedToEdit),
                            item,
                            ...itemList.slice(itemIndexSelectedToEdit + 1),
                        ],
                        itemIndexSelectedToEdit: null,
                    };
                } else {
                    newState = { itemList: [...itemList, item] };
                }
            } else if (!!item && !item.key && !item.value && item.includes('|')) {
                // Item is a string with pipes in it - we will strip and separate the values to be individual keywords
                const commaSepListToArray = item.split('|');
                const cleanArray = commaSepListToArray.filter(item => item.trim() !== '');
                const totalArray = [...itemList, ...cleanArray];
                if (totalArray.length > maxCount && maxCount > 0) {
                    totalArray.length = maxCount;
                }
                newState = { itemList: [...totalArray] };
            } else {
                if (itemIndexSelectedToEdit !== null && itemIndexSelectedToEdit > -1) {
                    const itemSelected = !!itemList[itemIndexSelectedToEdit].key
                        ? { ...itemList[itemIndexSelectedToEdit], key: item }
                        : item;
                    newState = {
                        itemList: [
                            ...itemList.slice(0, itemIndexSelectedToEdit),
                            itemSelected,
                            ...itemList.slice(itemIndexSelectedToEdit + 1),
                        ],
                        itemIndexSelectedToEdit: null,
                    };
                } else {
                    // Item is just a string - so just add it
                    newState = { itemList: [...itemList, item] };
                }
            }

            // onAddItem lets the caller adjust the new state (e.g. sort the list) before it is applied
            const result = onAddItem(newState) || newState;
            setItemList(result.itemList);
            if ('itemIndexSelectedToEdit' in result) setItemIndexSelectedToEdit(result.itemIndexSelectedToEdit);
        }
    };

    const moveUpList = (item, index) => {
        /* istanbul ignore next */
        if (index === 0) return;
        const nextList = itemList[index - 1];
        setItemList([...itemList.slice(0, index - 1), item, nextList, ...itemList.slice(index + 1)]);
    };

    const moveDownList = (item, index) => {
        /* istanbul ignore next */
        if (index === itemList.length - 1) return;
        const nextList = itemList[index + 1];
        setItemList([...itemList.slice(0, index), nextList, item, ...itemList.slice(index + 2)]);
    };

    const deleteItem = (item, index) => {
        setItemList(itemList.filter((_, i) => i !== index));
    };

    const deleteAllItems = () => {
        setItemList([]);
    };

    const editItem = index => {
        setItemIndexSelectedToEdit(index);
    };

    const renderListsRows = itemList.map((item, index) => {
        return (
            <ListRow
                key={item.key || item.id || `${item}-${index}`}
                index={index}
                item={item}
                canMoveDown={index !== itemList.length - 1}
                canMoveUp={index !== 0}
                onMoveUp={moveUpList}
                onMoveDown={moveDownList}
                onDelete={deleteItem}
                onEdit={editItem}
                {...((locale && locale.row) || {})}
                hideReorder={hideReorder}
                disabled={disabled}
                itemTemplate={rowItemTemplate}
                canEdit={canEdit}
                listRowId={`${listEditorId}-list-row-${index}`}
            />
        );
    });

    return (
        <div className={`${className}`} id={`${listEditorId}-list-editor`} data-testid={`${listEditorId}-list-editor`}>
            <FormComponent
                inputField={inputField}
                key={(!!itemIndexSelectedToEdit && `${listEditorId}-form`) || 'list-editor-form'}
                onAdd={addItem}
                remindToAdd={remindToAdd}
                {...((locale && locale.form) || {})}
                isValid={isValid}
                error={error}
                disabled={disabled || (maxCount > 0 && itemList.length >= maxCount)}
                maxInputLength={maxInputLength}
                normalize={inputNormalizer}
                category={category}
                required={required}
                itemSelectedToEdit={getItemSelectedToEdit(itemList, itemIndexSelectedToEdit)}
                itemIndexSelectedToEdit={itemIndexSelectedToEdit}
                listEditorId={listEditorId}
            />
            {itemList.length > 0 && (
                <ListRowHeader
                    onDeleteAll={deleteAllItems}
                    hideReorder={hideReorder || itemList.length < 2}
                    disabled={disabled}
                    listEditorId={listEditorId}
                    {...((locale && locale.header) || {})}
                />
            )}
            {!!scrollList && itemList.length >= scrollListHeight / 55 ? (
                <div
                    className={'ListEditor-scrollable-list'}
                    id={`${listEditorId}-list`}
                    data-testid={`${listEditorId}-list`}
                    style={{
                        width: '100%',
                        height: scrollListHeight,
                        overflowX: 'hidden',
                        overflowY: 'scroll',
                    }}
                >
                    {renderListsRows}
                </div>
            ) : (
                <div id={`${listEditorId}-list`} data-testid={`${listEditorId}-list`}>
                    {renderListsRows}
                </div>
            )}
            <FormHelperText error={error} children={errorText} />
        </div>
    );
};

ListEditor.propTypes = {
    formComponent: PropTypes.oneOfType([PropTypes.func.isRequired, PropTypes.object.isRequired]),
    inputField: PropTypes.oneOfType([
        PropTypes.object, // eg connected auto complete fields
        PropTypes.func,
    ]),
    className: PropTypes.string,
    searchKey: PropTypes.object.isRequired,
    maxCount: PropTypes.number,
    isValid: PropTypes.func,
    disabled: PropTypes.bool,
    onChange: PropTypes.func,
    locale: PropTypes.object,
    hideReorder: PropTypes.bool,
    distinctOnly: PropTypes.bool,
    error: PropTypes.bool,
    errorText: PropTypes.string,
    remindToAdd: PropTypes.bool,
    transformFunction: PropTypes.func.isRequired,
    maxInputLength: PropTypes.number,
    inputNormalizer: PropTypes.func,
    rowItemTemplate: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
    category: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    required: PropTypes.bool,
    scrollList: PropTypes.bool,
    scrollListHeight: PropTypes.number,
    canEdit: PropTypes.bool,
    getItemSelectedToEdit: PropTypes.func,
    listEditorId: PropTypes.string.isRequired,
    onAddItem: PropTypes.func,
};

export default ListEditor;
